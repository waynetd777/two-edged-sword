// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The translation page: the app in English beside the app in the language being translated, and
// under them the string chosen in either, with its translation to check or change. Work is kept in
// this browser (drafts.ts) and downloaded as a file that tools/dictcheck.py apply puts in the repo.
//
// ?lang=af&screen=settings&key=Language opens the page there.

import { StrictMode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { type Dict, type Entry, isRtl, type Lang, LANGS, type PluralForms } from "../../src/i18n";
import { DICTS } from "../../src/lang/index.ts";
import en from "../../src/lang/en.ts";
import { examples, faithProblems, type FaithWord, faithWords, type Form, formsOf, problems } from "./check";
import { useAccount } from "./account";
import { AccountMenu } from "./AccountMenu";
import { changedKeys, type Draft, loadDraft, saveDraft, type Status, status } from "./drafts";
import type { FromFrame, Side, ToFrame } from "./messages";
import { guideAdvice, type GuideId, guideOf, guideProblems, GUIDES, type Piece } from "./guide";
import { type Guide, loadGuide } from "./guideFiles";
import { atEdge, KEY, KeyList, MAC } from "./keys";
import GROUPED from "virtual:groups";
import { type Option, Picker } from "./Picker";
import { PHONE_GROUPS, PHONE_SCREENS } from "./phoneScreens";
import { GROUPS, SCREENS } from "./screens";
import { SendWork } from "./SendWork";
import { keepTheme, showTheme, theme as firstTheme } from "./theme";
import { Tooltips } from "./Tooltips";
import { Welcome, welcomeWanted } from "./Welcome";
import "./editor.css";

const url = new URLSearchParams(location.search);
/** Back from GitHub without having signed in. Said once, not each time the page is opened again. */
const signInFailed = url.get("signin") === "failed";
if (signInFailed) {
  url.delete("signin");
  history.replaceState(null, "", `?${url}`);
}
const TARGETS = LANGS.filter((l) => l.id !== "en" && DICTS[l.id]);
const NAMES = new Intl.DisplayNames(["en"], { type: "language", fallback: "none" });
/** A language's name in English; not every browser knows Classical Syriac's. */
const inEnglish = (l: Lang): string => NAMES.of(l) ?? (l === "syc" ? "Syriac" : LANGS.find((x) => x.id === l)!.label);
// The strings only the phone app has are counted and listed with it, and all the rest with the desktop's:
// those the two share are the same translation, so it's enough to check them in one.
const PHONE_KEYS = GROUPED.mobile.flatMap((g) => g.keys);
const KEYS = GROUPED.desktop.flatMap((g) => g.keys);
const GROUP_OF = new Map([...GROUPED.desktop, ...GROUPED.mobile].flatMap((g) => g.keys.map((k) => [k, g.name] as const)));
/** Which string to be at when another screen has opened, and whether the cursor goes in its translation or the list. */
interface Arrival {
  /** onward: the first unchecked, or on to the next screen when there's none here. */
  at: "unchecked" | "onward" | "first" | "last";
  where?: "box" | "list";
}

/** The help guides, in the Screen menu after the app's own screens. */
const HELP: Record<GuideId, string> = {
  features: "Features",
  "getting-started": "Getting started",
  reading: "Reading",
  study: "Study",
  manuscripts: "Manuscripts",
  journal: "Journal",
  "quiet-time": "Quiet time",
  prayer: "Prayer",
  ask: "Ask",
  library: "Library",
  phone: "The phone app’s guide",
};
interface Page {
  id: string;
  name: string;
  /** The window's width, before it's scaled to fit. */
  width?: number;
}
const guidePage = (g: GuideId): Page => ({ id: `guide:${g}`, name: HELP[g], width: 820 });
/** An iPhone's width; editor.css has its shape. */
const PHONE_WIDTH = 393;
type App = "desktop" | "mobile";
const PAGES: Record<App, Page[]> = {
  desktop: [...SCREENS, ...GUIDES.filter((g) => g !== "phone").map(guidePage)],
  mobile: [...PHONE_SCREENS.map((x) => ({ ...x, width: PHONE_WIDTH })), guidePage("phone")],
};
const pageOf = (id: string | null) => [...PAGES.desktop, ...PAGES.mobile].find((x) => x.id === id);
const appOf = (id: string): App => (PAGES.mobile.some((x) => x.id === id) ? "mobile" : "desktop");
const LANGUAGES: Option[] = TARGETS.map((l) => ({ id: l.id, name: inEnglish(l.id), also: l.label })).sort((a, b) =>
  a.name.localeCompare(b.name, "en"),
);
const places = (app: App, groups: { name: string; screens: { id: string; name: string }[] }[]): Option[] => [
  ...groups.flatMap((g) => g.screens.map((x) => ({ id: x.id, name: x.name, group: g.name }))),
  ...PAGES[app].filter((x) => x.id.startsWith("guide:")).map((x) => ({ id: x.id, name: x.name, group: "Help guides" })),
];
const PLACES: Record<App, Option[]> = { desktop: places("desktop", GROUPS), mobile: places("mobile", PHONE_GROUPS) };
const SYSTEM: Record<string, string> = { mac: "a Mac", windows: "Windows", ios: "an iPhone or iPad", android: "Android" };
/** The app's window, before it's scaled to fit. */
const WIDTH = 1100;

const STATUS: Record<Status, string> = {
  todo: "Not checked yet",
  same: "Still in English",
  changed: "Changed by you",
  ok: "Checked by you",
};

/** A piece of a guide without its Markdown, for the list. */
const plain = (s: string) =>
  s
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|`/g, "");

const short = (s: string) => (s.length > 220 ? `${s.slice(0, 220).trimEnd()}…` : s);

const text = (e: Entry | undefined) => (typeof e === "string" ? e : (e?.other ?? ""));

function Frame({
  side,
  lang,
  screen,
  frame,
  onLoad,
  opening,
}: {
  side: Side;
  lang: Lang;
  screen: string;
  frame: React.RefObject<HTMLIFrameElement | null>;
  onLoad: () => void;
  /** Still on its way to the screen asked for. */
  opening: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: WIDTH, h: 700 });
  useLayoutEffect(() => {
    const { width: w, height: h } = box.current!.getBoundingClientRect();
    setSize({ w, h });
    const o = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    o.observe(box.current!);
    return () => o.disconnect();
  }, []);
  const { width = WIDTH, name } = pageOf(screen)!;
  const page = screen.startsWith("guide:") ? "guide" : appOf(screen) === "mobile" ? "phone" : "app";
  const scale = size.w / width;
  return (
    <section className="pane">
      <h2>
        <span
          data-tip={
            side === "en"
              ? "The original. Clicking here chooses the same words on the other side"
              : "Your translation. Changes show here as you type"
          }
        >
          {side === "en" ? "English" : inEnglish(lang)}
        </span>
      </h2>
      <div className="screen" ref={box}>
        <iframe
          ref={frame}
          aria-label={`The ${screen.startsWith("guide:") ? "help" : "app"} in ${side === "en" ? "English" : inEnglish(lang)}`}
          src={`${page}.html?lang=${lang}&screen=${screen}${screen.startsWith("tray") ? "&view=tray" : ""}`}
          onLoad={onLoad}
          style={{ width, height: size.h / scale, transform: `scale(${scale})` }}
        />
        {opening && (
          <p className="opening" role="status">
            Opening “{name}”…
          </p>
        )}
      </div>
    </section>
  );
}

/** The boxes for one string: one, or one for each plural form the language has. */
function Fields({ lang, src, value, onChange }: { lang: Lang; src: Entry; value: Entry; onChange: (e: Entry) => void }) {
  const dir = isRtl(lang) ? "rtl" : "ltr";
  if (typeof src === "string")
    return (
      <textarea
        aria-label="Translation"
        lang={lang}
        dir={dir}
        rows={Math.min(5, Math.ceil(text(value).length / 70) + 1)}
        value={text(value)}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  const got: PluralForms = typeof value === "string" ? { one: value, other: value } : value;
  return (
    <div className="forms">
      {formsOf(lang).map((f: Form) => (
        <label key={f}>
          <span>
            <b>{f}</b> {examples(lang, f) && `such as ${examples(lang, f)}`}
          </span>
          <input lang={lang} dir={dir} value={got[f] ?? ""} onChange={(e) => onChange({ ...got, [f]: e.target.value })} />
        </label>
      ))}
    </div>
  );
}

function Editor() {
  const [lang, setLangId] = useState<Lang>(() => {
    const want = url.get("lang") ?? localStorage.getItem("tes-translate-lang");
    return TARGETS.find((l) => l.id === want)?.id ?? TARGETS[0].id;
  });
  const [screen, setScreen] = useState(
    () => (pageOf(url.get("screen")) ?? pageOf(localStorage.getItem("tes-translate-screen")))?.id ?? SCREENS[0].id,
  );
  const [draft, setDraft] = useState<Draft>(() => loadDraft(lang));
  const [pick, setPick] = useState(true);
  const [key, setKey] = useState<string | null>(() =>
    url.get("key") && (en[url.get("key")!] !== undefined || guideOf(url.get("key")!)) ? url.get("key") : null,
  );
  /** The strings where the last click landed: its text, then the tooltips of what it's in. */
  const [here, setHere] = useState<string[]>([]);
  const [seen, setSeen] = useState<string[]>([]);
  /** The list shows every string the app has, for those no screen here shows (errors, rare messages). */
  const [all, setAll] = useState(false);
  const [filter, setFilter] = useState("");
  const [words, setWords] = useState<FaithWord[]>([]);
  const [kept, setKept] = useState(true);
  const [note, setNote] = useState("");
  /** Nothing's left to check on this screen, so Enter goes to the next. */
  const [finished, setFinished] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(welcomeWanted);
  const [signingIn, setSigningIn] = useState(false);
  /** Asks for the cursor in the translation, or on the chosen string in the list. */
  const [cursor, setCursor] = useState<{ in: "box" | "list" | "find" } | null>(null);
  const toBox = useCallback(() => setCursor({ in: "box" }), []);
  /** The change last undone, for Esc to put back. */
  const undone = useRef<{ at: string; entry: Entry } | null>(null);
  /** The screen on its way was asked for to go on with, so its first unchecked string is chosen. */
  const goingOn = useRef<Arrival | null>(null);
  /** The strings on each screen opened so far. */
  const known = useRef(new Map<string, string[]>());
  const skipped = useRef(new Set<string>());
  /** The strings been to since this screen opened, which the arrows go back to even once they're checked. */
  const visited = useRef(new Set<string>());
  const enFrame = useRef<HTMLIFrameElement>(null);
  const toFrame = useRef<HTMLIFrameElement>(null);
  const [theme, setTheme] = useState(firstTheme);
  const other = theme === "dark" ? "light" : "dark";
  const started = Object.keys(draft.edits).length > 0 || Object.keys(draft.ok).length > 0;
  const inHelp = screen.startsWith("guide:");
  const app = appOf(screen);
  const mobile = app === "mobile";
  /** The language's help guides, once loaded. */
  const [guides, setGuides] = useState<{ lang: Lang; all: Guide[] } | null>(null);
  useEffect(() => {
    let on = true;
    void Promise.all(GUIDES.map((g) => loadGuide(g, lang))).then((all) => on && setGuides({ lang, all }));
    return () => {
      on = false;
    };
  }, [lang]);
  // The app's strings and the guides' pieces together, by name (guide.ts names): the English, and the translation as it is now.
  const { from, dict, kinds, pieceKeys } = useMemo(() => {
    const from: Dict = { ...en };
    const dict: Dict = { ...DICTS[lang] };
    const kinds = new Map<string, Piece>();
    const pieceKeys: string[] = [];
    for (const g of guides?.lang === lang ? guides.all : [])
      g.names.forEach((n, i) => {
        if (!g.en[i].text) return;
        from[n] = g.en[i].text;
        if (g.has) dict[n] = g.to[i].text;
        kinds.set(n, g.en[i]);
        pieceKeys.push(n);
      });
    return { from, dict, kinds, pieceKeys };
  }, [guides, lang]);
  const guideMissing = inHelp && guides?.lang === lang && !guides.all.find((g) => `guide:${g.id}` === screen)!.has;
  /** What's wrong with a translation: a string of the app's, or a piece of a guide. */
  const faults = useCallback(
    (k: string, e: Entry) =>
      kinds.has(k) ? guideProblems(kinds.get(k)!.kind, text(from[k]), text(e)) : from[k] === undefined ? [] : problems(from[k], e),
    [kinds, from],
  );

  const send = useCallback(
    (side: Side, m: ToFrame) => (side === "en" ? enFrame : toFrame).current?.contentWindow?.postMessage(m, location.origin),
    [],
  );
  const both = useCallback(
    (m: ToFrame) => {
      send("en", m);
      send("to", m);
    },
    [send],
  );

  useEffect(() => {
    let on = true;
    setWords([]);
    void faithWords(lang).then((w) => on && setWords(w));
    localStorage.setItem("tes-translate-lang", lang);
    return () => {
      on = false;
    };
  }, [lang]);

  // Where to carry on from, another day.
  useEffect(() => {
    localStorage.setItem("tes-translate-screen", screen);
    // The address too, so that reloading the page comes back here.
    const now = new URLSearchParams(location.search);
    if (now.get("screen") !== screen) now.delete("key");
    now.set("lang", lang);
    now.set("screen", screen);
    history.replaceState(null, "", `?${now}`);
  }, [lang, screen]);

  const choose = useCallback(
    (k: string | null, scroll: boolean) => {
      setKey(k);
      if (k !== null) visited.current.add(k);
      setNote("");
      setFinished(false);
      both({ type: "select", key: k, scroll });
    },
    [both],
  );

  /** What each frame last finished opening, and what they should be showing. */
  const [ready, setReady] = useState({ en: "", to: "" });
  const at = `${lang} ${screen}`;
  // Shown as it is after a while, should a screen never say it's ready.
  useEffect(() => {
    const t = window.setTimeout(() => setReady({ en: at, to: at }), 8000);
    return () => window.clearTimeout(t);
  }, [at]);

  useEffect(() => {
    const hear = (e: MessageEvent<FromFrame>) => {
      if (e.origin !== location.origin) return;
      const from = e.source === enFrame.current?.contentWindow ? "en" : e.source === toFrame.current?.contentWindow ? "to" : null;
      if (!from) return;
      const m = e.data;
      if (m.type === "ready") setReady((r) => ({ ...r, [from]: at }));
      else if (m.type === "seen") {
        if (from === "to") setSeen(m.keys.filter((k) => en[k] !== undefined || guideOf(k)));
      } else if (m.type === "pick") {
        const ks = m.keys.filter((k) => en[k] !== undefined || guideOf(k));
        setHere(ks);
        if (ks.length) {
          choose(ks[0], false);
          toBox();
        } else {
          choose(null, false);
          setNote("Those words can’t be translated here: they come from a Bible, book, note or list, not from the app itself.");
        }
      } else send(from === "en" ? "to" : "en", { type: "deed", deed: m.deed });
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, [choose, send, toBox, at]);

  useEffect(() => both({ type: "mode", pick }), [both, pick]);
  useEffect(() => {
    showTheme(theme);
    both({ type: "theme", theme });
  }, [theme, both]);
  const loaded = (side: Side) => () => {
    send(side, { type: "mode", pick });
    send(side, { type: "select", key, scroll: true });
  };
  // A string named in the address, or chosen before the frames were ready, is scrolled to once it's there.
  const waiting = useRef(true);
  useEffect(() => {
    if (!waiting.current || !seen.length) return;
    waiting.current = false;
    if (key) both({ type: "select", key, scroll: true });
  }, [seen, key, both]);

  const { account, ways, flush, saving, changed, signOut, deleteAccount } = useAccount(lang, (l, d) => {
    if (l !== lang) return;
    for (const k of changedKeys(draft, d)) send("to", { type: "entry", key: k, entry: d.edits[k] ?? dict[k] ?? from[k] });
    setDraft(d);
  });
  const keep = (d: Draft) => {
    setDraft(d);
    setKept(saveDraft(lang, d));
    changed();
  };
  const value = key === null ? "" : (draft.edits[key] ?? dict[key] ?? from[key] ?? "");
  const wrong = useMemo(() => (key === null ? [] : faults(key, value)), [key, value, faults]);
  // Advice, not a mistake: someone who speaks the language may know better.
  const advice = useMemo(() => {
    if (key === null) return [];
    const own = kinds.has(key)
      ? guideAdvice(text(from[key]), text(value), (label) =>
          typeof en[label] === "string" ? text(draft.edits[label] ?? dict[label]) : undefined,
        )
      : [];
    return [...own, ...faithProblems(words, key, value)];
  }, [key, value, words, kinds, from, dict, draft]);

  const change = (k: string, e: Entry) => {
    const edits = { ...draft.edits, [k]: e };
    const { [k]: _, ...ok } = draft.ok;
    keep({ edits, ok });
    setNote("");
    setFinished(false);
    send("to", { type: "entry", key: k, entry: e });
  };
  const undo = (k: string) => {
    undone.current = { at: `${lang} ${k}`, entry: draft.edits[k] };
    const { [k]: _, ...edits } = draft.edits;
    const { [k]: __, ...ok } = draft.ok;
    keep({ edits, ok });
    setNote("Your change is undone. Esc puts it back.");
    setFinished(false);
    toBox();
    send("to", { type: "entry", key: k, entry: dict[k] ?? from[k] });
  };

  const left = (d: Draft, k: string) => {
    const s = status(k, d, dict, from);
    return s === "todo" || s === "same" || (s === "changed" && faults(k, d.edits[k]).length > 0);
  };
  const show = (id: string) => {
    goingOn.current = null;
    visited.current.clear();
    setScreen(id);
    setSeen([]);
    setHere([]);
    choose(null, false);
  };
  const pages = PAGES[app];
  const place = pages.findIndex((x) => x.id === screen);
  const after = pages[(place + 1) % pages.length];
  /** Opens a screen, at its first unchecked string unless told otherwise. */
  const open = (id: string, arrival: Arrival = { at: "unchecked" }) => {
    show(id);
    setAll(false);
    setNote(`Opening “${pageOf(id)!.name}”…`);
    goingOn.current = arrival;
  };
  /** The next screen, round from the last to the first; or the one before, if there is one. */
  const goOn = (by = 1) => {
    const to = by > 0 ? after : pages[place - 1];
    if (to) open(to.id);
  };
  /** Passed over in this visit: the same words are on many screens, and aren't asked about on each. */
  const isSkipped = (k: string) => skipped.current.has(`${lang} ${k}`);
  const fresh = (d: Draft, k: string) => left(d, k) && !isSkipped(k);
  /** On to the next screen with something to check. Those known to have nothing are passed over unopened. */
  const onward = (d = draft) => {
    const to = [...pages.slice(place + 1), ...pages.slice(0, place)].find((x) => known.current.get(x.id)?.some((k) => fresh(d, k)) ?? true);
    if (to) return open(to.id, { at: "onward" });
    // Round to where it began: what was above that.
    const k = known.current.get(screen)?.find((x) => fresh(d, x));
    if (k !== undefined) {
      setHere([]);
      go(k);
      return toBox();
    }
    choose(null, false);
    setNote(
      pages.some((x) => known.current.get(x.id)?.some((y) => left(d, y)))
        ? "Every screen is done, but for what you skipped."
        : mobile
          ? "Every screen is done. All strings has the few that none of them shows."
          : "Every screen is done. All strings has those that none of them shows, such as errors, and Mobile, at the top, has the phone app’s.",
    );
  };
  /** Chooses a string from the list, opening the guide it's in when that's another. */
  const go = (k: string) => {
    const g = guideOf(k);
    if (g && screen !== `guide:${g}`) show(`guide:${g}`);
    choose(k, true);
  };
  /** The next string nobody has looked at: past the end of this screen, on another. All strings starts again from the top. */
  const next = (d = draft) => {
    // Still opening.
    if (!listed.length) return;
    const at = key === null ? -1 : listed.indexOf(key);
    const ahead = listed.slice(at + 1);
    const rest = all ? [...ahead, ...listed.slice(0, Math.max(at, 0))] : ahead;
    // What was skipped is offered again when there's nothing else here.
    const k = rest.find((x) => fresh(d, x)) ?? (all || key === null ? rest.find((x) => left(d, x)) : undefined);
    if (k !== undefined) {
      setHere([]);
      go(k);
      toBox();
    } else if (key !== null && !all) onward(d);
    else if (key !== null && left(d, key)) {
      setNote("This is the only one left.");
      toBox();
    } else if (all) setNote("Everything in this list is done.");
    else {
      setNote(`Everything ${inHelp ? "in this guide" : "on this screen"} is done.`);
      setFinished(true);
    }
  };
  const skip = () => {
    if (key !== null) skipped.current.add(`${lang} ${key}`);
    next();
  };
  /** The string before or after this one in the list; past either end of a screen's, on a screen that side of it. On a
   *  screen, those checked before it was opened are passed over: many are on every screen. */
  const step = (by: number, where: "box" | "list" = "box") => {
    const i = key === null ? -1 : listed.indexOf(key);
    const way = i < 0 ? listed : by > 0 ? listed.slice(i + 1) : listed.slice(0, i);
    const wanted = (x: string) => all || left(draft, x) || visited.current.has(x);
    const k = by > 0 ? way.find(wanted) : way.filter(wanted).at(-1);
    if (k === undefined) return i >= 0 && !all ? beyond(by, where) : undefined;
    setHere([]);
    go(k);
    setCursor({ in: where });
  };
  /** By the arrows, to a screen after or before this one with something to check. Not round from the very last to the
   *  first, which would be lost rather than next. */
  const beyond = (by: number, where?: "box" | "list") => {
    const way = by > 0 ? pages.slice(place + 1) : pages.slice(0, place).reverse();
    const to = way.find((x) => known.current.get(x.id)?.some((k) => left(draft, k)) ?? true);
    if (to) open(to.id, { at: by > 0 ? "first" : "last", where });
    else setNote(`Everything ${by > 0 ? "after" : "before"} this is done.`);
  };
  const right = () => {
    if (key === null || wrong.length) return;
    const d = { ...draft, ok: { ...draft.ok, [key]: value } };
    keep(d);
    next(d);
  };

  // The help is counted by itself, as its pieces are far longer than the app's strings.
  const keys = inHelp ? pieceKeys : mobile ? PHONE_KEYS : KEYS;
  const done = keys.filter((k) => !left(draft, k)).length;
  const listed = useMemo(() => {
    if (!all) return seen;
    const f = filter.trim().toLowerCase();
    return f ? keys.filter((k) => `${text(from[k])} ${text(draft.edits[k] ?? dict[k])}`.toLowerCase().includes(f)) : keys;
  }, [all, filter, seen, draft, dict, from, keys]);
  /** What's listed under its headings: the part of the app or the guide it's in, when there's more than one. */
  const sections = useMemo(() => {
    const got: { name: string; keys: string[] }[] = [];
    for (const k of listed) {
      const g = guideOf(k);
      const name = !all ? "" : g ? HELP[g] : (GROUP_OF.get(k) ?? "");
      if (got.at(-1)?.name !== name) got.push({ name, keys: [] });
      got.at(-1)!.keys.push(k);
    }
    return got;
  }, [listed, all]);
  const list = useRef<HTMLUListElement>(null);
  const edit = useRef<HTMLDivElement>(null);
  const find = useRef<HTMLInputElement>(null);
  useEffect(() => {
    list.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [key, listed]);
  // What's found is read from the top.
  useEffect(() => {
    if (filter) list.current?.scrollTo({ top: 0 });
  }, [filter]);
  useEffect(() => {
    if (!cursor) return;
    if (cursor.in === "find") {
      find.current?.focus();
      return find.current?.select();
    }
    if (cursor.in === "list") return list.current?.querySelector<HTMLElement>('[aria-current="true"]')?.focus({ preventScroll: true });
    const box = edit.current?.querySelector<HTMLInputElement | HTMLTextAreaElement>("textarea, .forms input");
    box?.focus();
    box?.setSelectionRange(box.value.length, box.value.length);
  }, [cursor]);
  // A screen may put the cursor in a box of its own as it opens; here it belongs to the translation.
  const opened = ready.en.split(" ")[1] === screen && ready.to === at;
  useEffect(() => {
    if (!opened || !pick || !(document.activeElement instanceof HTMLIFrameElement)) return;
    document.activeElement.blur();
    toBox();
  }, [opened, pick, toBox]);
  const arrive = () => {
    if (!opened) return;
    if (seen.length || guideMissing) known.current.set(screen, seen);
    const arrival = goingOn.current;
    if (!arrival || !(seen.length || guideMissing)) return;
    goingOn.current = null;
    const { at: to, where } = arrival;
    if (to === "onward" && !seen.some((k) => fresh(draft, k))) return onward();
    setNote("");
    if (to === "first" || to === "last") {
      const k = to === "first" ? seen.find((x) => left(draft, x)) : seen.filter((x) => left(draft, x)).at(-1);
      if (k === undefined) return beyond(to === "first" ? 1 : -1, where);
      choose(k, true);
      return setCursor({ in: where ?? "box" });
    }
    next();
    // With nothing to put the cursor in, off the menu or button that was used, so the keys go on from here.
    if (!seen.some((k) => left(draft, k)) && document.activeElement instanceof HTMLElement) document.activeElement.blur();
  };
  const arrived = useRef(arrive);
  useEffect(() => {
    arrived.current = arrive;
  });
  useEffect(() => arrived.current(), [opened, seen, guideMissing]);

  const onKey = (e: KeyboardEvent) => {
    // Enter and Esc choose the characters of Chinese, Japanese and Korean before they do anything here.
    if (e.defaultPrevented || keysOpen || sendOpen || welcomeOpen || e.isComposing || e.keyCode === 229) return;
    const on = e.target instanceof Element ? e.target : null;
    const box = on?.closest(".edit") && on.matches("textarea, input") ? (on as HTMLTextAreaElement | HTMLInputElement) : null;
    const finding = on === find.current;
    const typing = !!box || !!on?.matches("textarea, input");
    const mod = e.metaKey || e.ctrlKey;
    const plain = !mod && !e.altKey && !e.shiftKey;
    const alt = e.altKey && !mod && !e.shiftKey;
    const down = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    const page = e.key === "PageDown" ? 1 : e.key === "PageUp" ? -1 : 0;
    const act = (f: () => void) => {
      e.preventDefault();
      f();
    };
    if (e.key === "Enter") {
      if (!mod && !alt && !(plain && (typing || !on?.closest("button")))) return;
      // Held down, it would call everything right unread.
      if (e.repeat) return e.preventDefault();
      if (finding && plain) return act(() => step(1));
      if (finished) return act(() => onward());
      if (alt || key === null) return act(skip);
      const forms = box ? [...edit.current!.querySelectorAll<HTMLInputElement>(".forms input")] : [];
      const form = plain ? forms[forms.indexOf(box as HTMLInputElement) + 1] : undefined;
      act(() => (form ? form.focus() : right()));
    } else if (down && alt) act(() => step(down));
    else if (down && plain) {
      if (box ? atEdge(box, down < 0) : !typing || finding) act(() => step(down, on?.closest("nav li") ? "list" : "box"));
    } else if (page && alt) act(() => goOn(page));
    else if (e.key === "Escape" && plain && box && key !== null) {
      const was = undone.current;
      if (draft.edits[key] !== undefined) act(() => undo(key));
      else if (was?.at === `${lang} ${key}`)
        act(() => {
          undone.current = null;
          change(key, was.entry);
        });
    } else if (e.key.toLowerCase() === "f" && (MAC ? e.metaKey && !e.ctrlKey : e.ctrlKey) && !e.altKey && !e.shiftKey && !finding)
      act(() => {
        setAll(true);
        setFinished(false);
        setCursor({ in: "find" });
      });
    else if (e.key === "?" && !mod && !typing) act(() => setKeysOpen(true));
  };
  const heard = useRef(onKey);
  useEffect(() => {
    heard.current = onKey;
  });
  useEffect(() => {
    const hear = (e: KeyboardEvent) => heard.current(e);
    window.addEventListener("keydown", hear);
    return () => window.removeEventListener("keydown", hear);
  }, []);
  const doneHere = listed.filter((k) => !left(draft, k)).length;

  /** Only what differs from the app's own. */
  const differing = Object.entries(draft.edits).filter(([k, e]) => from[k] !== undefined && JSON.stringify(e) !== JSON.stringify(dict[k]));
  /** Goes to the first with a mistake the checks can see; false when there's none. */
  const mistaken = () => {
    const bad = differing.filter(([k, e]) => faults(k, e).length);
    if (!bad.length) return false;
    go(bad[0][0]);
    setNote(`${bad.length === 1 ? "This translation needs" : `${bad.length} translations need`} fixing before your work can go.`);
    return true;
  };
  const download = () => {
    if (mistaken()) return;
    const file = {
      language: lang,
      translations: Object.fromEntries(differing.filter(([k]) => !guideOf(k))),
      guides: Object.fromEntries(
        GUIDES.map(
          (g) => [g, Object.fromEntries(differing.filter(([k]) => guideOf(k) === g).map(([k, e]) => [k, text(e)]))] as const,
        ).filter(([, e]) => Object.keys(e).length),
      ),
      checked: Object.keys(draft.ok).filter((k) => from[k] !== undefined),
    };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2) + "\n"], { type: "application/json" }));
    a.download = `two-edged-sword-${lang}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <div className="page">
      <header>
        <h1>Translate Two-edged Sword</h1>
        <Picker
          label="Language"
          tip="The language you’re translating into"
          find="Find a language"
          options={LANGUAGES}
          value={lang}
          onChange={(id) => {
            const l = id as Lang;
            setLangId(l);
            setDraft(loadDraft(l));
            setSeen([]);
            setFinished(false);
            setNote("");
          }}
        />
        <div className="seg" role="group" aria-label="App">
          {(["desktop", "mobile"] as const).map((a) => (
            <button
              key={a}
              aria-pressed={app === a}
              data-tip={a === "desktop" ? "The app on a computer" : "The app on a phone"}
              onClick={() => a !== app && open(PAGES[a][0].id)}
            >
              {a === "desktop" ? "Desktop" : "Mobile"}
            </button>
          ))}
        </div>
        <Picker
          label="Screen"
          tip="The part of the app, or the help guide, to translate"
          find="Find a screen or guide"
          options={PLACES[app]}
          value={screen}
          onChange={(id) => id !== screen && open(id)}
        />
        <div className="seg" role="group" aria-label="What a click does" hidden={inHelp}>
          <button aria-pressed={pick} data-tip="A click on any words chooses them to translate" onClick={() => setPick(true)}>
            Choose text
          </button>
          <button
            aria-pressed={!pick}
            data-tip="Clicks work the app, on both sides, to reach other parts of it"
            onClick={() => setPick(false)}
          >
            Use the app
          </button>
        </div>
        <div className="end">
          <span
            className="progress"
            data-tip={`What you’ve checked or changed, of ${inHelp ? "all the help guides" : mobile ? "the strings only the phone app has. The rest are counted with the desktop app" : "every string in the desktop app"}`}
          >
            <progress max={keys.length} value={done} aria-label={inHelp ? "Help done" : "Strings done"} /> {done.toLocaleString("en")} of{" "}
            {keys.length.toLocaleString("en")} {inHelp ? "in the help done" : "done"}
          </span>
          {ways.send ? (
            <span
              data-tip={
                started
                  ? "Sends your translations in this language, to go in the app"
                  : "Nothing to send yet: check or change a translation first"
              }
            >
              <button onClick={() => !mistaken() && setSendOpen(true)} disabled={!started}>
                Send my work
              </button>
            </span>
          ) : (
            <span
              data-tip={started ? "A file of your work in this language" : "Nothing to download yet: check or change a translation first"}
            >
              <button onClick={download} disabled={!started}>
                Download
              </button>
            </span>
          )}
          <AccountMenu
            account={account}
            saving={saving}
            ways={ways}
            back={`/?lang=${lang}&screen=${screen}`}
            signOut={signOut}
            deleteAccount={deleteAccount}
            signingIn={signingIn}
            setSigningIn={setSigningIn}
          />
          <button className="icon" aria-label="Keys" data-tip={`What the keys do (${KEY.help})`} onClick={() => setKeysOpen(true)}>
            <svg
              viewBox="0 0 24 24"
              width="17"
              height="17"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="2" y="5" width="20" height="14" rx="2.5" />
              <path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12.5h.01M10 12.5h.01M14 12.5h.01M18 12.5h.01M8 16h8" />
            </svg>
          </button>
          <button
            className="icon"
            aria-label={`Change to ${other}`}
            data-tip={`Change to ${other}, here and in the app`}
            onClick={() => {
              keepTheme(other);
              setTheme(other);
            }}
          >
            <svg
              viewBox="0 0 24 24"
              width="17"
              height="17"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {other === "light" ? (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                </>
              ) : (
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
              )}
            </svg>
          </button>
        </div>
      </header>
      {signInFailed && account.state === "out" && <p className="warn">Signing in with GitHub didn’t work. Try again.</p>}
      {!kept && <p className="warn">This browser isn’t keeping your work. Download it before you close the page.</p>}

      {guideMissing && <p className="warn">This guide isn’t translated yet, so both sides are in English and it can’t be changed here.</p>}

      <div className={`work ${mobile && !inHelp ? "mobile" : ""}`}>
        <main>
          <Frame side="en" lang="en" screen={screen} frame={enFrame} onLoad={loaded("en")} opening={ready.en.split(" ")[1] !== screen} />
          <Frame side="to" lang={lang} screen={screen} frame={toFrame} onLoad={loaded("to")} opening={ready.to !== at} />
        </main>

        <footer>
          <nav aria-label="Strings">
            <h2>
              <span className="seg" role="group" aria-label="Which strings are listed">
                <button
                  aria-pressed={!all}
                  data-tip={`Only what’s in this ${inHelp ? "guide" : "screen"}`}
                  onClick={() => (setAll(false), setFinished(false))}
                >
                  {inHelp ? "This guide" : "This screen"}
                </button>
                <button
                  aria-pressed={all}
                  data-tip={
                    inHelp
                      ? "Every piece of every guide"
                      : mobile
                        ? "Every string only the phone app has, with those no screen shows, such as errors"
                        : "Every string, with those no screen shows, such as errors"
                  }
                  onClick={() => (setAll(true), setFinished(false))}
                >
                  {inHelp ? "All the help" : "All strings"}
                </button>
              </span>
              <span data-tip="Checked or changed, of those listed">{listed.length ? `${doneHere} of ${listed.length}` : ""}</span>
            </h2>
            {all && (
              <input
                ref={find}
                type="search"
                placeholder={`Find in English or the translation (${KEY.find})`}
                aria-label="Find a string"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            )}
            <ul ref={list}>
              {sections.flatMap((s) => [
                s.name && (
                  <li key={`in ${s.name}`} className="section">
                    <h3>{s.name}</h3>
                    <span>
                      {s.keys.filter((k) => !left(draft, k)).length} of {s.keys.length}
                    </span>
                  </li>
                ),
                ...s.keys.map((k) => (
                  <li key={k}>
                    <button
                      aria-current={k === key}
                      data-tip={`${short(plain(text(from[k])))}\n${STATUS[status(k, draft, dict, from)]}`}
                      onClick={() => {
                        setHere([]);
                        go(k);
                        toBox();
                      }}
                    >
                      <i className={status(k, draft, dict, from)} />
                      {plain(text(from[k]))}
                    </button>
                  </li>
                )),
              ])}
            </ul>
          </nav>
          <div className="edit" ref={edit}>
            {key === null ? (
              <p className="hint">
                {note ||
                  (inHelp
                    ? "Click a heading, paragraph, list item or table cell on either side to check or change its translation."
                    : "Click any words in either picture to check or change their translation. For a button without words, this shows its tooltip.")}
              </p>
            ) : (
              <>
                {here.length > 1 && (
                  <div className="here">
                    {here.map((k) => (
                      <button
                        key={k}
                        aria-pressed={k === key}
                        data-tip={short(plain(text(from[k])))}
                        onClick={() => (choose(k, false), toBox())}
                      >
                        {plain(text(from[k]))}
                      </button>
                    ))}
                  </div>
                )}
                <p className="source">
                  {text(from[key])
                    .split(/(\{\w+\})/)
                    .map((s, i) =>
                      i % 2 ? (
                        <code
                          key={i}
                          data-tip="The app puts a name or number here. Keep it just as it is, wherever it goes in your sentence"
                        >
                          {s}
                        </code>
                      ) : (
                        s
                      ),
                    )}
                </p>
                <Fields
                  key={key}
                  lang={lang}
                  src={from[key] ?? ""}
                  value={value}
                  onChange={(e) => change(key, kinds.has(key) ? text(e).replace(/\n/g, " ") : e)}
                />
                {[...wrong, ...advice].map((w) => (
                  <p className="warn" key={w}>
                    {w}
                  </p>
                ))}
                <div className="acts">
                  <span
                    data-tip={wrong.length ? "Fix what’s noted above first" : `Marks it as checked and goes to the next (${KEY.right})`}
                  >
                    <button className="primary" onClick={right} disabled={!!wrong.length}>
                      Looks right
                    </button>
                  </span>
                  <button data-tip={`Leaves it unchecked and goes to the next (${KEY.skip})`} onClick={skip}>
                    Skip
                  </button>
                  {draft.edits[key] !== undefined && (
                    <button data-tip={`Puts back the app’s own translation (${KEY.undo})`} onClick={() => undo(key)}>
                      Undo my change
                    </button>
                  )}
                  <span className="hint">
                    {note ||
                      STATUS[status(key, draft, dict, from)] +
                        (seen.length && !seen.includes(key) ? (inHelp ? " · not in this guide" : " · not on this screen") : "") +
                        (kinds.get(key)?.only ? ` · shown on ${SYSTEM[kinds.get(key)!.only!]} only` : "")}
                  </span>
                </div>
              </>
            )}
            {key === null && (
              <div className="acts">
                <button
                  className="primary"
                  data-tip={
                    finished
                      ? `Goes to the next ${inHelp ? "guide" : "screen"} with something to check (${KEY.right})`
                      : `Goes through them one by one, in order (${KEY.right})`
                  }
                  onClick={() => (finished ? onward() : next())}
                  disabled={!listed.length}
                >
                  {finished ? "Carry on" : "Start with the first unchecked"}
                </button>
                <button data-tip={`Goes to “${after.name}” (${KEY.nextScreen})`} onClick={() => goOn()}>
                  {inHelp ? "Next guide" : "Next screen"}
                </button>
              </div>
            )}
          </div>
        </footer>
      </div>
      <Tooltips />
      {sendOpen && (
        <SendWork
          lang={lang}
          language={inEnglish(lang)}
          changed={differing.length}
          user={account.state === "in" ? account.user : null}
          signedIn={account.state === "in"}
          flush={flush}
          signIn={() => setSigningIn(true)}
          download={download}
          onClose={() => setSendOpen(false)}
        />
      )}
      {keysOpen && <KeyList onClose={() => setKeysOpen(false)} howTo={() => setWelcomeOpen(true)} />}
      {welcomeOpen && <Welcome onClose={() => setWelcomeOpen(false)} />}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Editor />
  </StrictMode>,
);
