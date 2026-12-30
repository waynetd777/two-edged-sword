// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// One help guide as the app shows it (src/guides.ts helpHtml), with every section open, in place of
// the app: ?lang=af&screen=guide:reading. Each piece of it (guide.ts) is one element here.

import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import { helpHtml } from "../../src/guides";
import { forPlatform } from "../../src/helpMd";
import { isRtl, type Lang } from "../../src/i18n";
import { DICTS } from "../../src/lang/index.ts";
import "../../src/styles.css";
import { loadDraft } from "./drafts";
import { GUIDES, type Piece, SYSTEMS } from "./guide";
import { loadGuide } from "./guideFiles";
import type { FromFrame, Side, ToFrame } from "./messages";
import { showTheme, theme } from "./theme";
import "./guide.css";

const q = new URLSearchParams(location.search);
// Only the app's languages and guides, whatever the address asks for.
const lang = (Object.keys(DICTS).find((l) => l === q.get("lang")) ?? "en") as Lang;
const id = GUIDES.find((g) => `guide:${g}` === q.get("screen")) ?? GUIDES[0];
const side: Side = lang === "en" ? "en" : "to";
const tell = (m: FromFrame) => window.parent.postMessage(m, location.origin);
const root = document.getElementById("guide")!;

/** Each piece back as Markdown, so that the app's own renderer draws it. */
function markdown(p: Piece, words: string, next: Piece | undefined, header: boolean): string {
  if (p.kind === "li") return `${p.first ? "\n" : ""}${p.mark} ${words}\n`;
  if (p.kind === "quote") return `> ${words}\n\n`;
  if (p.kind === "h3") return `### ${words}\n`;
  if (p.kind !== "cell") return `${words}\n\n`;
  const last = next?.kind !== "cell" || next.row;
  return `${p.row ? "|" : ""} ${words} |${last ? (header ? "\n|---|\n" : "\n") : ""}`;
}

async function start() {
  showTheme(theme());
  const guide = await loadGuide(id, lang);
  const at = new Map(guide.names.map((n, i) => [n, i]));
  const words = guide.to.map((p) => p.text);
  if (side === "to")
    for (const [n, e] of Object.entries(loadDraft(lang).edits)) if (at.has(n) && typeof e === "string") words[at.get(n)!] = e;
  document.documentElement.lang = lang;
  document.documentElement.dir = side === "to" && guide.has && isRtl(lang) ? "rtl" : "ltr";
  let chosen: number | null = null;

  const draw = () => {
    const holder = document.createElement("div");
    let run: number[] = [];
    let md = "";
    const flush = () => {
      if (!run.length) return;
      const div = document.createElement("div");
      div.className = "help-text";
      div.innerHTML = helpHtml(forPlatform(md, [], SYSTEMS));
      const els = div.querySelectorAll<HTMLElement>("h4, p, li, th, td, blockquote");
      run.forEach((i, k) => els[k] && (els[k].dataset.i = String(i)));
      holder.append(div);
      run = [];
      md = "";
    };
    let header = false;
    guide.to.forEach((p, i) => {
      // Words that would change the shape of the guide while they're half typed stay on one line, and an emptied piece keeps its place.
      const w = words[i].replace(/\s+/g, " ").trim() || (p.text ? "…" : "");
      if (p.kind === "h1" || p.kind === "h2") {
        flush();
        const h = document.createElement(p.kind);
        h.dataset.i = String(i);
        h.textContent = w;
        holder.append(h);
        return;
      }
      if (p.kind === "cell" && p.row) header = guide.to[i - 1]?.kind !== "cell";
      if (p.kind !== "li" && guide.to[i - 1]?.kind === "li") md += "\n";
      md += markdown(p, w, guide.to[i + 1], header);
      if (p.kind === "cell" && guide.to[i + 1]?.kind !== "cell") md += "\n";
      run.push(i);
    });
    flush();
    root.replaceChildren(...holder.childNodes);
    mark();
  };
  const el = (i: number) => root.querySelector<HTMLElement>(`[data-i="${i}"]`);
  const mark = () => {
    root.querySelector(".chosen")?.classList.remove("chosen");
    if (chosen !== null) el(chosen)?.classList.add("chosen");
  };
  draw();
  tell({ type: "ready", side });
  tell({ type: "seen", side, keys: guide.names.filter((_, i) => guide.en[i].text) });

  document.addEventListener("click", (e) => {
    e.preventDefault();
    const hit = (e.target as Element).closest<HTMLElement>("[data-i]");
    if (hit && guide.en[Number(hit.dataset.i)].text) tell({ type: "pick", side, keys: [guide.names[Number(hit.dataset.i)]] });
  });

  // The two sides keep the same piece at the top, as a translation is seldom as long as its English.
  let put = -1;
  document.addEventListener("scroll", () => {
    if (Math.abs(window.scrollY - put) < 2) return;
    put = -1;
    const top = [...root.querySelectorAll<HTMLElement>("[data-i]")].filter((x) => x.getBoundingClientRect().top <= 0).pop();
    const r = top?.getBoundingClientRect();
    tell({
      type: "deed",
      side,
      deed: { kind: "top", piece: top ? Number(top.dataset.i) : -1, part: r ? Math.min(1, -r.top / Math.max(1, r.height)) : 0 },
    });
  });
  window.addEventListener("message", (e: MessageEvent<ToFrame>) => {
    if (e.origin !== location.origin || e.source !== window.parent) return;
    const m = e.data;
    if (m.type === "theme") showTheme(m.theme);
    else if (m.type === "select") {
      chosen = m.key === null ? null : (at.get(m.key) ?? null);
      mark();
      const x = chosen === null ? null : el(chosen);
      const r = x?.getBoundingClientRect();
      if (m.scroll && x && r && (r.top < 0 || r.bottom > window.innerHeight)) x.scrollIntoView({ block: "center", behavior: "instant" });
    } else if (m.type === "entry") {
      if (side === "to" && at.has(m.key) && typeof m.entry === "string") {
        words[at.get(m.key)!] = m.entry;
        draw();
      }
    } else if (m.type === "deed" && m.deed.kind === "top") {
      const r = m.deed.piece < 0 ? null : el(m.deed.piece)?.getBoundingClientRect();
      window.scrollTo({ top: r ? window.scrollY + r.top + m.deed.part * r.height : 0, behavior: "instant" });
      put = window.scrollY;
    }
  });
}
void start();
