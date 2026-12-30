// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// What the page's two frames do, whichever app they run (frame.ts the desktop's, phone.ts the
// phone's): keeps track of which string each piece of text came from (tags.ts), shows a changed
// translation at once, and does again what is done in the other frame.

import * as i18n from "../../src/i18n";
import { DICTS } from "../../src/lang/index.ts";
import { loadDraft } from "./drafts";
import { showTheme, theme } from "./theme";
import type { Deed, FromFrame, Path, Side, ToFrame } from "./messages";
import { hasTags, read, remake, strip, wrap } from "./tags";

export const q = new URLSearchParams(location.search);
/** One of the app's languages, or English: the address could ask for anything, "__proto__" too. */
export const lang = (Object.keys(DICTS).find((l) => l === q.get("lang")) ?? "en") as i18n.Lang;
const side: Side = lang === "en" ? "en" : "to";
const tell = (m: FromFrame) => window.parent.postMessage(m, location.origin);

// --- Which string is where -------------------------------------------------------------------

type Call = Parameters<i18n.Tagger>[1];
const calls: Call[] = [];
const ids = new Map<string, number>();
const tagger: i18n.Tagger = (text, call) => {
  const k = JSON.stringify([call.src, call.params, call.n, call.other]);
  let id = ids.get(k);
  if (id === undefined) {
    id = calls.push(call) - 1;
    ids.set(k, id);
  }
  return wrap(id, text);
};

const ATTRS = ["title", "data-tip", "aria-label", "placeholder", "alt", "aria-description", "label", "data-placeholder"];
/** The text as the app wrote it, marks and all, of each text node and attribute that has any. */
const texts = new WeakMap<Text, string>();
const attrs = new WeakMap<Element, Map<string, string>>();

function noteText(n: Text) {
  if (hasTags(n.data)) {
    texts.set(n, n.data);
    n.data = strip(n.data);
  } else {
    const raw = texts.get(n);
    if (raw !== undefined && strip(raw) !== n.data) texts.delete(n);
  }
}
function noteAttr(el: Element, a: string) {
  const v = el.getAttribute(a);
  const m = attrs.get(el);
  // The app moves a title to data-tip to show it (Tooltips in ui.tsx): its marks go along.
  const title = m?.get("title");
  if (a === "data-tip" && title !== undefined && v === strip(title)) m!.set(a, title);
  else if (v !== null && hasTags(v)) {
    if (m) m.set(a, v);
    else attrs.set(el, new Map([[a, v]]));
    el.setAttribute(a, strip(v));
  } else if (m?.has(a) && strip(m.get(a)!) !== v) m.delete(a);
}
function noteAll(root: Node) {
  if (root instanceof Text) return noteText(root);
  if (!(root instanceof Element)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n: Node | null = root; n; n = w.nextNode()) {
    if (n instanceof Text) noteText(n);
    else for (const a of ATTRS) noteAttr(n as Element, a);
  }
}

// The menu-bar window has no scene to wait for.
const isTray = q.get("view") === "tray";

let seenTimer: number | undefined;
new MutationObserver((ms) => {
  for (const m of ms) {
    if (m.type === "characterData") noteText(m.target as Text);
    else if (m.type === "attributes") noteAttr(m.target as Element, m.attributeName!);
    else m.addedNodes.forEach(noteAll);
  }
  window.clearTimeout(seenTimer);
  seenTimer = window.setTimeout(tellSeen, 250);
}).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });

interface Place {
  key: string;
  el: Element;
  /** The text it's in, or none for a tooltip or other attribute. */
  text?: { node: Text; from: number; to: number };
}
const app = () => document.getElementById("root")!;

/** The phone app keeps every screen in the page, all but one hidden. */
const shown = (n: Node) => (n instanceof Element && n.matches(".screen[hidden]") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);

/** Every tagged string in an element, in the order it's written: an element's own attributes first. */
function places(root: Element, hidden = false): Place[] {
  const out: Place[] = [];
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, hidden ? null : shown);
  for (let n: Node | null = root; n; n = w.nextNode()) {
    if (n instanceof Text) {
      const raw = texts.get(n);
      if (raw)
        for (const s of read(raw).spans)
          out.push({ key: calls[s.id].src, el: n.parentElement!, text: { node: n, from: s.from, to: s.to } });
    } else {
      const el = n as Element;
      attrs.get(el)?.forEach((raw) => {
        for (const s of read(raw).spans) out.push({ key: calls[s.id].src, el });
      });
    }
  }
  return out;
}
const keysOf = (ps: Place[]) => [...new Set(ps.map((p) => p.key))];

function tellSeen() {
  if (document.getElementById("splash")) {
    seenTimer = window.setTimeout(tellSeen, 250);
    return;
  }
  // The language was changed in the app's own Settings: the frame is for one language, so it starts again.
  if (i18n.getLang() !== lang) return location.reload();
  tell({ type: "seen", side, keys: keysOf(places(app())) });
  // The menu-bar window goes by the computer's own until it's told.
  if (isTray) showTheme(theme());
  if (isTray) tell({ type: "ready", side });
}

// --- A changed translation -------------------------------------------------------------------

const again = (id: number): string => {
  const c = calls[id];
  const params =
    c.params &&
    Object.fromEntries(Object.entries(c.params).map(([k, v]) => [k, typeof v === "string" && hasTags(v) ? (remake(v, again) ?? v) : v]));
  return c.other === undefined ? i18n.t(c.src, params) : i18n.pn(c.n!, c.src, c.other, params);
};

/** Writes the string's new translation wherever it shows. React still has the old text, so its next
 *  render of a changed text writes over this with the same. */
function rewrite(key: string) {
  for (const p of places(app(), true)) {
    if (p.key !== key) continue;
    if (p.text) {
      const raw = texts.get(p.text.node);
      const now = raw && remake(raw, again);
      if (now) p.text.node.data = now;
    } else
      attrs.get(p.el)?.forEach((raw, a) => {
        const now = remake(raw, again);
        if (now) p.el.setAttribute(a, now);
      });
  }
}

// --- Choosing text, and showing what's chosen ---------------------------------------------------

const shield = document.createElement("div");
shield.style.cssText = "position:fixed;inset:0;z-index:2147483646;cursor:pointer";
const boxes = document.createElement("div");
boxes.style.cssText = "position:fixed;inset:0;z-index:2147483645;pointer-events:none";

/** What's under the pointer, behind the shield that keeps clicks from the app. */
function under<T>(f: () => T): T {
  const was = shield.style.pointerEvents;
  shield.style.pointerEvents = "none";
  try {
    return f();
  } finally {
    shield.style.pointerEvents = was;
  }
}

// The app looks for what's at a point too (a word clicked in a commentary), and must find its own.
const elementAt = document.elementFromPoint.bind(document);
document.elementFromPoint = (x, y) => under(() => elementAt(x, y));

const rectsOf = (p: Place): DOMRect[] => {
  if (!p.text) return [p.el.getBoundingClientRect()];
  const r = document.createRange();
  r.setStart(p.text.node, Math.min(p.text.from, p.text.node.length));
  r.setEnd(p.text.node, Math.min(p.text.to, p.text.node.length));
  return [...r.getClientRects()];
};
const inside = (r: DOMRect, x: number, y: number) => x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 2 && y <= r.bottom + 2;

/** The strings at a point: the text there, then the tooltip and labels of what it's in. */
function at(x: number, y: number): string[] {
  let el = document.elementFromPoint(x, y);
  for (let up = 0; el && el !== app() && up < 5; el = el.parentElement, up++) {
    const ps = places(el);
    // The innermost of the strings whose words are under the pointer comes last.
    const hit = ps.filter((p) => p.text && rectsOf(p).some((r) => inside(r, x, y))).reverse();
    const own = ps.filter((p) => !p.text && p.el === el);
    if (hit.length || own.length) return keysOf([...hit, ...own]);
    // Beside the words of a small thing (a button's padding): its words, when it hasn't many.
    const all = keysOf(ps);
    if (all.length) return all.length <= 3 ? all : [];
  }
  return [];
}

function inSight(p: Place): boolean {
  const r = rectsOf(p)[0];
  const top = r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return !!top && (p.el.contains(top) || top.contains(p.el));
}

/** Whether there are words at a point, whosever they are. */
function wordsAt(x: number, y: number): boolean {
  const el = document.elementFromPoint(x, y);
  return [...(el?.childNodes ?? [])].some((n) => {
    if (!(n instanceof Text) || !n.data.trim()) return false;
    const r = document.createRange();
    r.selectNodeContents(n);
    return [...r.getClientRects()].some((b) => inside(b, x, y));
  });
}

let chosen: string | null = null;
let hover: string | null = null;
function drawBoxes() {
  const want: [string | null, string][] = [
    [hover === chosen ? null : hover, "1.5px dashed #2f81f7"],
    [chosen, "2.5px solid #e8590c"],
  ];
  const html = want
    .filter(([k]) => k !== null)
    .flatMap(([k, line]) =>
      places(app())
        .filter((p) => p.key === k)
        .flatMap(rectsOf)
        .filter((r) => r.width && r.height)
        .map(
          (r) =>
            `<i style="position:absolute;left:${r.left - 3}px;top:${r.top - 2}px;width:${r.width + 6}px;height:${r.height + 4}px;box-sizing:border-box;border:${line};border-radius:5px"></i>`,
        ),
    )
    .join("");
  if (boxes.innerHTML !== html) boxes.innerHTML = html;
}
// Often enough to follow scrolling, seldom enough to cost nothing.
window.setInterval(() => (chosen || hover || boxes.firstChild) && drawBoxes(), 60);

// The app closes its popups on a press outside them, and the shield is outside everything. Heard here
// first (this runs before the app starts), a press on the shield never reaches the app.
const PRESSES = [
  "pointerdown",
  "mousedown",
  "pointerup",
  "mouseup",
  "pointermove",
  "mousemove",
  "click",
  "dblclick",
  "contextmenu",
] as const;
for (const type of PRESSES)
  window.addEventListener(
    type,
    (e) => {
      if (e.target !== shield) return;
      e.stopImmediatePropagation();
      // Keeps the focus where it is, as an open box may close without it.
      if (type === "mousedown" || type === "contextmenu") e.preventDefault();
      if (type === "mousemove") hover = at(e.clientX, e.clientY)[0] ?? null;
      if (type !== "click") return;
      const keys = at(e.clientX, e.clientY);
      if (keys.length || wordsAt(e.clientX, e.clientY)) tell({ type: "pick", side, keys });
    },
    true,
  );
// Nor does the app hear that the focus has gone to the translation being typed: it would close things then too.
for (const type of ["blur", "focusout"] as const)
  window.addEventListener(type, (e) => (shield.style.display !== "none" || !document.hasFocus()) && e.stopImmediatePropagation(), true);
shield.addEventListener("mouseleave", () => (hover = null));
// The shield is over everything, so it passes the wheel on to what it covers.
shield.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    for (let el = document.elementFromPoint(e.clientX, e.clientY); el; el = el.parentElement) {
      const y = el.scrollTop,
        x = el.scrollLeft;
      if (!/auto|scroll/.test(getComputedStyle(el).overflow)) continue;
      el.scrollBy({ left: e.deltaX, top: e.deltaY, behavior: "instant" });
      if (el.scrollTop !== y || el.scrollLeft !== x) return;
    }
  },
  { passive: false },
);

// --- Keeping the two in step ----------------------------------------------------------------------

function pathOf(el: Element): Path {
  const p: Path = [];
  for (let e: Element | null = el; e && e !== document.body; e = e.parentElement) p.unshift([...e.parentElement!.children].indexOf(e));
  return p;
}
const elAt = (p: Path) => p.reduce<Element | undefined>((e, i) => e?.children[i], document.body);

/** Where a scroller was put by the other frame, so that isn't sent back as the reader's own scrolling. */
const put = new WeakMap<Element, { x: number; y: number }>();
const part = (at: number, all: number, seen: number) => (all > seen ? at / (all - seen) : 0);

document.addEventListener(
  "scroll",
  (e) => {
    const el = e.target;
    if (!(el instanceof Element)) return;
    const w = put.get(el);
    if (w && Math.abs(w.x - el.scrollLeft) < 2 && Math.abs(w.y - el.scrollTop) < 2) return;
    put.delete(el);
    const x = part(el.scrollLeft, el.scrollWidth, el.clientWidth),
      y = part(el.scrollTop, el.scrollHeight, el.clientHeight);
    tell({ type: "deed", side, deed: { kind: "scroll", path: pathOf(el), x, y } });
  },
  true,
);
document.addEventListener(
  "click",
  (e) => {
    const el = e.target as Element;
    // Nothing leaves the page.
    if (el.closest("a[href]")) e.preventDefault();
    if (!e.isTrusted || el === shield) return;
    const r = el.getBoundingClientRect();
    tell({
      type: "deed",
      side,
      deed: { kind: "click", path: pathOf(el), x: part(e.clientX - r.left, r.width, 0), y: part(e.clientY - r.top, r.height, 0) },
    });
  },
  true,
);
document.addEventListener(
  "input",
  (e) => {
    const el = e.target as HTMLInputElement;
    if (e.isTrusted && "value" in el) tell({ type: "deed", side, deed: { kind: "value", path: pathOf(el), value: el.value } });
  },
  true,
);

function redo(d: Deed) {
  if (d.kind === "top") return; // a help guide's (guideFrame.ts)
  const el = elAt(d.path);
  if (!el) return;
  if (d.kind === "scroll") {
    const x = d.x * (el.scrollWidth - el.clientWidth),
      y = d.y * (el.scrollHeight - el.clientHeight);
    el.scrollTo({ left: x, top: y, behavior: "instant" });
    put.set(el, { x: el.scrollLeft, y: el.scrollTop });
  } else if (d.kind === "click") {
    const r = el.getBoundingClientRect();
    const at = { bubbles: true, cancelable: true, clientX: r.left + d.x * r.width, clientY: r.top + d.y * r.height };
    el.dispatchEvent(new PointerEvent("pointerdown", at));
    el.dispatchEvent(new MouseEvent("mousedown", at));
    el.dispatchEvent(new PointerEvent("pointerup", at));
    el.dispatchEvent(new MouseEvent("mouseup", at));
    el.dispatchEvent(new MouseEvent("click", at));
  } else if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
    // A checkbox or radio button was changed by the click already.
    if (el instanceof HTMLInputElement && /checkbox|radio/.test(el.type)) return;
    // React keeps track of the value itself, so it's set through the browser's own setter and announced.
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el) as object, "value")?.set?.call(el, d.value);
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
  }
}

window.addEventListener("message", (e: MessageEvent<ToFrame>) => {
  if (e.origin !== location.origin || e.source !== window.parent) return;
  const m = e.data;
  if (m.type === "theme") showTheme(m.theme);
  else if (m.type === "mode") {
    shield.style.display = m.pick ? "" : "none";
    if (!m.pick) hover = null;
  } else if (m.type === "select") {
    chosen = m.key;
    if (m.scroll && m.key !== null) {
      const p = places(app()).find((x) => x.key === m.key);
      // Only when it's out of sight, as scrolling closes some popups.
      if (p && !inSight(p)) p.el.scrollIntoView({ block: "center", behavior: "instant" });
    }
    drawBoxes();
  } else if (m.type === "entry") {
    if (side === "to") DICTS[lang]![m.key] = m.entry;
    rewrite(m.key);
  } else redo(m.deed);
});

// --- Starting the app -----------------------------------------------------------------------------

/** A selector whose labels are given in English, in this frame's language. */
export const inLanguage = (q: string) => q.replace(/="([^"]+)"/g, (_, v: string) => `="${CSS.escape(i18n.tIn(lang, v))}"`);

export const ready = () => tell({ type: "ready", side });

/** Starts an app: `native` stands in for its Rust side, as the last thing before it. The user agent is
 *  the app's own computer's or phone's, whichever the translator has. */
export async function run(userAgent: string, native: () => Promise<unknown>, main: () => Promise<unknown>) {
  showTheme(theme());
  Object.defineProperty(navigator, "userAgent", { get: () => userAgent });
  if (side === "to") Object.assign(DICTS[lang]!, loadDraft(lang).edits);
  i18n.setTagger(tagger);
  await native();
  document.body.append(boxes, shield);
  await main();
}
