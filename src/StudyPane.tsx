// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { mapHint, orderModules } from "./study";
import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Cover, JUSTIFIED, licenceOf, SOURCE, splitCover } from "./About";
import { api, Article, Commentary, Coverage, isMapBook, ModuleInfo, Verse } from "./api";
import { book, BOOKS, fmtRef, mentionsPassage, Ref } from "./bible";
import { AskPanel } from "./Ask";
import { plainText, renderHtml, docSegments } from "./esword";
import { intlLocale, t } from "./i18n";
import { Icon } from "./icons";
import { ImageViewer } from "./ImageViewer";
import { imagePlaces, Place, PlacePopover } from "./MapPlaces";
import { findRefs } from "./md";
import { DictAt, useApp } from "./state";
import { ClearButton, Popover, TrailButtons, useTrail, wordAt, wordHover } from "./ui";
import { useAssistant } from "./assistant";
import { bookName, fmtRefUI } from "./booknames";

export type StudyTab = "commentary" | "dictionary" | "notes" | "maps" | "ask" | "about";

interface Props {
  tab: StudyTab;
  setTab: (t: StudyTab) => void;
  book: number;
  chapter: number;
  verse: number;
  selRef: Ref | null;
  verses: Verse[];
  follow: boolean;
  setFollow: (f: boolean) => void;
  dict: DictAt | null;
  setDict: (d: DictAt | null) => void;
  askSeed: string | null;
  clearAskSeed: () => void;
  commentary: string | null;
  setCommentary: (m: string | null) => void;
  /** A word clicked in a commentary: look it up as a Bible word is. `where` names the commentary. */
  onWord?: (word: string, rect: DOMRect, verse: Ref, where: string) => void;
}

/** Hovering a reference shows the verse; clicking opens it. */
export function useRefPreview(bible: string, side: "below" | "right" = "below") {
  // `r` for a passage; `head`/`sub` for a book's chapter (the book's title, the chapter's).
  const [prev, setPrev] = useState<{ r?: Ref; head?: string; sub?: string; rect: DOMRect; text: string } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  // Bumped by every hover change and hide, so a fetch still in flight when the mouse left is dropped.
  const gen = useRef(0);
  // Nothing lands after the screen has gone.
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      gen.current++;
    },
    [],
  );
  const onRefHover = (r: Ref | null, el: HTMLElement | null, from = bible) => {
    window.clearTimeout(timer.current);
    const g = ++gen.current;
    if (!r || !el) {
      timer.current = window.setTimeout(() => setPrev(null), 150);
      return;
    }
    const rect = el.getBoundingClientRect();
    timer.current = window.setTimeout(async () => {
      const to = r.toChapter ? 200 : (r.to ?? r.verse ?? 200);
      try {
        const [p] = await api.passages(from, [{ book: r.book, chapter: r.chapter, from: r.verse ?? 1, to: r.verse ? to : 6 }]);
        if (g !== gen.current) return;
        setPrev({ r, rect, text: p.verses.map((v) => (p.verses.length > 1 ? `${v.v} ` : "") + plainText(v.text)).join(" ") });
      } catch {
        /* not in this Bible */
      }
    }, 350);
  };
  /** The same preview for a reference book's or devotional's chapter: its opening sentences. */
  const onDocHover = (d: { module: string; title: string; kind?: string; book?: string; para?: number } | null, el: HTMLElement | null) => {
    window.clearTimeout(timer.current);
    const g = ++gen.current;
    if (!d || !el) {
      timer.current = window.setTimeout(() => setPrev(null), 150);
      return;
    }
    const rect = el.getBoundingClientRect();
    timer.current = window.setTimeout(async () => {
      try {
        const html =
          d.kind === "devotional" ? await api.devotion(d.module, d.title) : (await api.article("reference", d.module, d.title))?.html;
        if (g !== gen.current) return;
        // A bookmarked paragraph shows that paragraph; a chapter, its opening.
        const all = d.para ? plainText(docSegments(html ?? "")[d.para - 1] ?? "") : plainText(html ?? "");
        // The first few sentences, up to about 300 characters.
        const sentences = all.match(/[^.!?]+[.!?]+["”’)]*\s*/g) ?? [all];
        let text = "";
        for (const s of sentences) {
          if (text && text.length + s.length > 300) break;
          text += s;
        }
        if (text.length > 340) text = text.slice(0, 337).trimEnd() + "…";
        setPrev({ head: d.book ?? d.module, sub: d.para ? `${d.title} · ¶${d.para}` : d.title, rect, text: text.trim() });
      } catch {
        /* chapter gone */
      }
    }, 350);
  };
  const pos = !prev
    ? {}
    : side === "right"
      ? { left: prev.rect.right + 8, top: Math.max(12, Math.min(prev.rect.top - 12, window.innerHeight - 280)) }
      : {
          left: Math.max(12, Math.min(prev.rect.left - 40, window.innerWidth - 340)),
          top: prev.rect.top > 260 ? prev.rect.top - 8 : prev.rect.bottom + 8,
          transform: prev.rect.top > 260 ? "translateY(-100%)" : undefined,
        };
  const node = prev && (
    <div className="popover" style={{ ...pos, width: 320, padding: "12px 14px", pointerEvents: "none" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginBottom: 6 }}>
        <b style={{ fontSize: 12, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {prev.r ? fmtRefUI(prev.r) : prev.head}
        </b>
        <span className="n" style={{ flexShrink: 0 }}>
          {t("click to open")}
        </span>
      </div>
      {prev.sub && <div style={{ font: "500 17px/1.25 var(--display)", marginBottom: 4 }}>{prev.sub}</div>}
      <div dir="auto" style={{ font: "400 15px/1.55 var(--serif)", maxHeight: 220, overflow: "hidden" }}>
        {prev.text}
      </div>
    </div>
  );
  return {
    onRefHover,
    onDocHover,
    preview: node,
    hide: () => {
      window.clearTimeout(timer.current);
      gen.current++;
      setPrev(null);
    },
  };
}

// A dictionary's entry names, lower-cased to the real name; loaded once per module for "See X" links.
const topicCache = new Map<string, Promise<Map<string, string>>>();
/** Resolves a name to an entry of the dictionary (not `self`), once its names have loaded. */
/** A dictionary's topics by the names a cross-reference may use ("See EKRON", "See PARABLE"): each topic's own name,
 *  then the parts of a combined one ("Ekron; Ekronite"), without a numbered or bracketed qualifier ("Absalom (1)",
 *  "Enon (Aenon)"), and singular or plural. A topic's own name always wins; else the first topic to claim a name. */
export function topicNames(ts: string[]): Map<string, string> {
  const m = new Map(ts.map((t) => [t.toLowerCase(), t]));
  const add = (k: string, t: string) => k && !m.has(k) && m.set(k, t);
  for (const t of ts)
    for (const part of t.toLowerCase().split(/\s*;\s*/)) {
      const bare = part.replace(/\s*\([^)]*\)\s*$/, "").trim();
      for (const k of [part, bare]) {
        add(k, t);
        add(k.endsWith("s") ? k.slice(0, -1) : k + "s", t);
      }
    }
  return m;
}

export function useTopics(module: string | undefined, self?: string) {
  const [names, setNames] = useState<Map<string, string> | null>(null);
  useEffect(() => {
    setNames(null);
    if (!module) return;
    let p = topicCache.get(module);
    if (!p) {
      p = api.topics("dictionary", module, "", 200000).then(topicNames);
      p.catch(() => topicCache.delete(module));
      topicCache.set(module, p);
    }
    let live = true;
    p.then((m) => live && setNames(m)).catch(() => {});
    return () => {
      live = false;
    };
  }, [module]);
  if (!names) return undefined;
  return (name: string) => {
    const t = names.get(name.toLowerCase());
    return t && t !== self ? t : undefined;
  };
}

/** Questions that suit the passage: its kind of writing, who is speaking, whether a verse or a chapter is in view. */
function bibleSuggestions(r: Ref, verses: Verse[]): string[] {
  const b = r.book,
    name = book(b).name;
  const inView = r.verse ? verses.filter((v) => v.v >= r.verse! && v.v <= (r.to ?? r.verse!)) : verses;
  const jesus = inView.some((v) => /<red>/i.test(v.text));
  const out = [r.verse ? `What is the main point of ${fmtRef(r, "short")}?` : `Summarise ${name} ${r.chapter}`];
  if (b <= 5) out.push("What does this show about God's covenant with Israel?");
  else if (b <= 17) out.push("What was happening historically at this point?");
  else if (b === 19) out.push("What kind of psalm is this, and how is it built?");
  else if (b === 20) out.push("How would I live this out today?");
  else if (b <= 22) out.push(`How does this fit the argument of ${name}?`);
  else if (b <= 39) out.push("Who was this spoken to, and has it been fulfilled?");
  else if (b <= 43) out.push(jesus ? "What did Jesus mean here?" : "How do the other Gospels tell this?");
  else if (b === 44) out.push("Where does this fit in the spread of the church?");
  else if (b <= 65) out.push("What problem was the writer addressing?");
  else out.push("How do the main schools of interpretation read this?");
  if (b <= 43 && b >= 40 && jesus) out.push("How do the other Gospels tell this?");
  out.push(b <= 39 ? "Where is this quoted or echoed in the New Testament?" : "What Old Testament background lies behind this?");
  if (!r.verse) out.push("How is this chapter structured?");
  else out.push("Are there any key words in the original language here?");
  return Array.from(new Set(out)).slice(0, 4);
}

/** A commentary's name, short enough for a chip: "Barnes", "JFB", "Pulpit". */
export function short(c: { abbrev: string; title: string }): string {
  const a = c.abbrev.replace(/^(Albert|Adam|John|Matthew|Joseph|C\. ?I\.|F\. ?B\.) /, "");
  if (a === "Jamieson-Fausset-Brown") return "JFB";
  return a.length > 18 ? a.split(/[\s-]/)[0] : a;
}

/** A commentary note's span, as a chip shows it: "3–5", or "2:3–5" outside chapter `ch`; nothing for one verse. */
export function rangeLabel(r: [number, number, number, number], ch: number) {
  const [cb, vb, ce, ve] = r;
  if (cb === ce && vb === ve) return "";
  if (cb === ce) return `${cb === ch ? "" : cb + ":"}${vb}–${ve}`;
  return `${cb}:${vb}–${ce}:${ve}`;
}

export { orderModules };

export function StudyPane(p: Props) {
  const app = useApp();
  const canAsk = useAssistant().available;
  const tabs: [StudyTab, string][] = [
    ["commentary", t("Commentary")],
    ["dictionary", t("Dictionary")],
    ["notes", t("Notes")],
    ["maps", t("Maps")],
    ...(canAsk ? [["ask", t("Ask")] as [StudyTab, string]] : []),
    ["about", t("About")],
  ];
  const tips: Record<StudyTab, string> = {
    commentary: t("Every commentary on the verse, with cross-references"),
    dictionary: t("Dictionary and encyclopedia articles"),
    notes: t("Your journal entries on this passage"),
    maps: t("Maps for this book"),
    ask: t("Ask about the verse or chapter, answered from your library"),
    about: t("About this Bible: its edition, source and terms"),
  };
  const vref: Ref = { book: p.book, chapter: p.chapter, verse: p.verse };
  const noteCount = app.journal.filter((e) => mentionsPassage(e, vref)).length;
  return (
    <aside className="study" aria-label={t("Study pane")}>
      <div className="tabs">
        {tabs.map(([t, l]) => (
          <button
            key={t}
            type="button"
            className={`tab ${p.tab === t ? "on" : ""}`}
            title={tips[t]}
            aria-label={t === "about" ? l : undefined}
            onClick={() => p.setTab(t)}
          >
            {t === "ask" && <Icon name="chat" />}
            {t === "about" ? <Icon name="info" /> : l}
            {t === "notes" && noteCount > 0 && <span className="n">{noteCount}</span>}
          </button>
        ))}
        <button
          type="button"
          className={`chip ${p.follow ? "on" : ""}`}
          style={{ marginInlineStart: "auto" }}
          aria-pressed={p.follow}
          title={t("Follow the selected verse")}
          onClick={() => p.setFollow(!p.follow)}
        >
          <Icon name="link" size={13} />
          {p.chapter}:{p.verse}
        </button>
      </div>
      {p.tab === "commentary" && <CommentaryTab {...p} vref={vref} />}
      {p.tab === "dictionary" && (
        <DictionaryTab dict={p.dict} setDict={p.setDict} onWord={p.onWord && ((w, rect, where) => p.onWord!(w, rect, vref, where))} />
      )}
      {p.tab === "notes" && <NotesTab vref={vref} selRef={p.selRef} />}
      {p.tab === "maps" && <MapsTab bookN={p.book} />}
      {p.tab === "about" && <AboutTab m={app.mod("bible", app.settings.bible)} what={t("Bible")} />}
      {p.tab === "ask" && (
        <AskPanel
          source={t("Read")}
          seed={p.askSeed}
          clearSeed={p.clearAskSeed}
          passage={p.selRef ?? { book: p.book, chapter: p.chapter }}
          verses={p.verses}
          suggestions={bibleSuggestions(p.selRef ?? { book: p.book, chapter: p.chapter }, p.verses)}
          full
        />
      )}
    </aside>
  );
}

/** References written as text in a module's description ("John 3:16") as e-Sword's <ref>s, so they open. */
function linkPlainRefs(html: string): string {
  return html
    .split(/(<[^>]+>)/)
    .map((part, i) => {
      if (i % 2) return part;
      let out = "",
        at = 0;
      for (const h of findRefs(part)) {
        const r = h.ref;
        const b = BOOKS[r.book - 1];
        if (!b) continue;
        const v = `${b.abbr} ${r.chapter}${r.verse ? `:${r.verse}` : ""}${r.toChapter ? `-${r.toChapter}:${r.to}` : r.to ? `-${r.to}` : ""}`;
        out += part.slice(at, h.index) + `<ref v="${v}">${part.slice(h.index, h.index + h.length)}</ref>`;
        at = h.index + h.length;
      }
      return out + part.slice(at);
    })
    .join("");
}

/** The study pane's About tab: the Bible or book being read, as its module describes itself, with its terms
 *  and where it came from. References in the description open the passage. */
export function AboutTab({ m, what }: { m: ModuleInfo | undefined; what: string }) {
  const app = useApp();
  const { onRefHover, preview, hide } = useRefPreview(app.settings.bible);
  // A cover the description opens with goes to the top right, the text round it.
  const [cover, body] = useMemo(() => {
    const [c, rest] = splitCover(m?.info ?? "");
    return [c, m ? linkPlainRefs(rest) : ""];
  }, [m]);
  if (!m) return <div className="empty">{t("Nothing is known about this {what}.", { what })}</div>;
  return (
    <div className="scroll" style={{ flexGrow: 1, padding: "14px 22px 20px" }}>
      {cover && <Cover src={cover} title={m.title} />}
      <b style={{ display: "block", font: "500 20px var(--display)", marginBottom: 6 }}>{m.title}</b>
      <div className="hint" style={{ fontSize: 12, marginBottom: 10 }}>
        {licenceOf(m)} · {m.source === "bundled" ? t("Built in") : t("From {source}", { source: SOURCE[m.source] })}
      </div>
      {m.info.trim() ? (
        <div className="es" style={{ fontSize: 13, lineHeight: 1.55, ...JUSTIFIED }}>
          {renderHtml(body, {
            onRef: (r) => {
              hide();
              app.open({ book: r.book, chapter: r.chapter, verse: r.verse, to: r.to }, "read");
            },
            onRefHover,
          })}
        </div>
      ) : (
        <div className="hint">{t("This {what} has no description.", { what })}</div>
      )}
      {preview}
    </div>
  );
}

/** The module chips above an article: a shelf that scrolls at a height the user drags (the handle
 *  under it), remembered in settings, so the article below gets the rest of the pane. */
function ChipShelf({ children }: { children: ReactNode }) {
  const app = useApp();
  const [drag, setDrag] = useState<number | null>(null);
  const h = Math.max(40, drag ?? app.settings.studyChipsH);
  const clamp = (n: number) => Math.round(Math.min(Math.max(n, 40), window.innerHeight * 0.6));
  const start = (e: React.PointerEvent) => {
    e.preventDefault();
    const y0 = e.clientY;
    const h0 = h;
    const move = (ev: PointerEvent) => setDrag(clamp(h0 + ev.clientY - y0));
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setDrag(null);
      app.set({ studyChipsH: clamp(h0 + ev.clientY - y0) });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  return (
    <>
      <div
        style={{
          height: h,
          flexShrink: 0,
          overflowY: "auto",
          display: "flex",
          gap: 6,
          padding: "10px 18px 0",
          alignContent: "start",
          flexWrap: "wrap",
        }}
      >
        {children}
      </div>
      <div
        onPointerDown={start}
        title={t("Drag to resize the module list")}
        style={{ height: 8, margin: "2px 18px", borderRadius: 4, cursor: "row-resize", background: "var(--border)", flexShrink: 0 }}
      />
    </>
  );
}

function CommentaryTab(p: Props & { vref: Ref }) {
  const app = useApp();
  const [cov, setCov] = useState<Coverage[]>([]);
  const [data, setData] = useState<Commentary | null>(null);
  const [intro, setIntro] = useState<"verse" | "chapter" | "book">("verse");
  const { onRefHover, preview, hide } = useRefPreview(app.settings.bible);
  // Following a note moves the pane, not the reader; the trail leads back to the verse being read.
  type At = { book: number; chapter: number; verse: number };
  const trail = useTrail<At>((a, b) => a.book === b.book && a.chapter === b.chapter && a.verse === b.verse);
  const reading: At = { book: p.book, chapter: p.chapter, verse: p.verse };
  useEffect(() => {
    trail.reset([reading]);
  }, [p.book, p.chapter, p.verse]); // eslint-disable-line react-hooks/exhaustive-deps
  const at = trail.cur ?? reading;
  const away = at.book !== p.book || at.chapter !== p.chapter || at.verse !== p.verse;
  useEffect(() => {
    let dead = false;
    api
      .coverage(at.book, at.chapter, at.verse)
      .then((c) => {
        if (!dead) setCov(c);
      })
      .catch(() => {
        if (!dead) setCov([]);
      });
    return () => {
      dead = true;
    };
  }, [at.book, at.chapter, at.verse]);
  const list = useMemo(
    () =>
      orderModules(
        cov.filter((c) => !app.xrefs.includes(c.id) && c.range),
        app.settings.commentaryOrder,
      ),
    [cov, app.xrefs, app.settings.commentaryOrder],
  );
  const current = (p.commentary && list.find((c) => c.id === p.commentary)) || list[0];
  useEffect(() => {
    if (!current) {
      setData(null);
      return;
    }
    let dead = false;
    api
      .commentary(current.id, at.book, at.chapter, at.verse)
      .then((d) => {
        if (!dead) setData(d);
      })
      .catch(() => {
        if (!dead) setData(null);
      });
    return () => {
      dead = true;
    };
  }, [current?.id, at.book, at.chapter, at.verse]); // eslint-disable-line react-hooks/exhaustive-deps
  const note = (r: Ref) => {
    hide();
    setIntro("verse");
    trail.visit({ book: r.book, chapter: r.chapter, verse: r.verse ?? 1 });
  };
  const goTrail = (d: number) => {
    hide();
    setIntro("verse");
    trail.go(d);
  };
  const open = (r: Ref) => {
    hide();
    app.open({ book: r.book, chapter: r.chapter, verse: r.verse, to: r.to });
  };
  const html = intro === "chapter" ? data?.chapter : intro === "book" ? data?.book : data?.verse.map((e) => e.html).join("");
  const others = cov.filter((c) => !app.xrefs.includes(c.id) && !c.range);
  return (
    <>
      <ChipShelf>
        {list.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`chip ${current?.id === c.id ? "on" : ""}`}
            title={c.title}
            onClick={() => {
              p.setCommentary(c.id);
              setIntro("verse");
            }}
          >
            {short(c)}
            {c.range && rangeLabel(c.range, at.chapter) && <span className="n">{rangeLabel(c.range, at.chapter)}</span>}
          </button>
        ))}
        {others.length > 0 && (
          <span className="n" style={{ alignSelf: "center" }} title={others.map((o) => o.title).join(", ")}>
            {t("{n} with nothing here", { n: others.length })}
          </span>
        )}
      </ChipShelf>
      <div className="scroll" style={{ flexGrow: 1, padding: "12px 22px 20px" }}>
        {current ? (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              {(trail.canBack || trail.canForward) && <TrailButtons trail={trail} onGo={goTrail} />}
              <span className="label">
                {current.title} ·{" "}
                {intro === "verse"
                  ? fmtRefUI({ book: at.book, chapter: at.chapter, verse: current.range?.[1], to: current.range?.[3] })
                  : intro === "chapter"
                    ? `${bookName(at.book)} ${at.chapter}`
                    : bookName(at.book)}
              </span>
              <span style={{ marginInlineStart: "auto", display: "flex", gap: 4 }}>
                {data?.chapter && (
                  <button
                    type="button"
                    className={`chip ${intro === "chapter" ? "on" : ""}`}
                    onClick={() => setIntro(intro === "chapter" ? "verse" : "chapter")}
                  >
                    {t("Chapter intro")}
                  </button>
                )}
                {data?.book && (
                  <button
                    type="button"
                    className={`chip ${intro === "book" ? "on" : ""}`}
                    onClick={() => setIntro(intro === "book" ? "verse" : "book")}
                  >
                    {t("Book intro")}
                  </button>
                )}
              </span>
            </div>
            {away && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 10,
                  padding: "6px 10px",
                  borderRadius: 8,
                  background: "var(--accentsoft)",
                  fontSize: 12.5,
                }}
              >
                <span>{t("Following a note, away from {ref}", { ref: fmtRefUI(p.vref) })}</span>
                <button
                  className="btn small"
                  type="button"
                  style={{ marginInlineStart: "auto" }}
                  onClick={() => {
                    setIntro("verse");
                    trail.visit(reading);
                  }}
                >
                  {t("Back to {chapter}:{verse}", { chapter: p.chapter, verse: p.verse })}
                </button>
              </div>
            )}
            <div
              className="es prose selectable clickwords"
              dir={app.mod("commentary", current.id)?.rtl ? "rtl" : undefined}
              {...wordHover}
              onClick={(e) => {
                const w = p.onWord && wordAt(e);
                if (w && current)
                  p.onWord!(
                    w.word,
                    w.rect,
                    { book: at.book, chapter: at.chapter, verse: at.verse },
                    t("{commentary} on {ref}", {
                      commentary: current.title,
                      ref: fmtRefUI({ book: at.book, chapter: at.chapter, verse: at.verse }),
                    }),
                  );
              }}
            >
              {html ? (
                renderHtml(html, { onRef: open, onRefHover, onStrongs: app.studyWord, onNote: note })
              ) : (
                <span className="n">{t("Nothing here.")}</span>
              )}
            </div>
          </>
        ) : (
          <div className="empty">
            {t("No commentary in your library covers {ref}.", { ref: fmtRefUI({ book: at.book, chapter: at.chapter, verse: at.verse }) })}
          </div>
        )}
      </div>
      <CrossRefs vref={p.vref} onOpen={open} onRefHover={onRefHover} />
      {preview}
    </>
  );
}

function CrossRefs({
  vref,
  onOpen,
  onRefHover,
}: {
  vref: Ref;
  onOpen: (r: Ref) => void;
  onRefHover: (r: Ref | null, el: HTMLElement | null) => void;
}) {
  const app = useApp();
  // The TSK and OpenBible's, a pill each as the commentaries have; the one chosen is kept.
  const mods = app.xrefs.map((id) => app.mod("commentary", id)).filter((m): m is ModuleInfo => !!m);
  const cur = mods.find((m) => m.id === app.settings.crossRefs) ?? mods[0];
  const [html, setHtml] = useState<string | null>(null);
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (!cur) return;
    let dead = false;
    api
      .commentary(cur.id, vref.book, vref.chapter, vref.verse!)
      .then((c) => {
        if (!dead) setHtml(c.verse.map((e) => e.html).join("") || null);
      })
      .catch(() => {
        if (!dead) setHtml(null);
      });
    return () => {
      dead = true;
    };
  }, [cur?.id, vref.book, vref.chapter, vref.verse]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!cur) return null;
  const count = (html?.match(/<ref>/g) || []).length;
  return (
    <section
      aria-label={t("Cross-references")}
      style={{
        flexShrink: 0,
        borderTop: "1px solid var(--border)",
        background: "var(--panel)",
        padding: "12px 22px 16px",
        maxHeight: open ? "42%" : undefined,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        minHeight: 0,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span className="label" style={{ marginInlineEnd: 4 }}>
          {t("Cross-references")}
        </span>
        {mods.length > 1 &&
          mods.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`chip ${cur.id === m.id ? "on" : ""}`}
              title={m.title}
              onClick={() => {
                app.set({ crossRefs: m.id });
                setOpen(true);
              }}
            >
              {short(m)}
            </button>
          ))}
        {mods.length === 1 && <span className="label">· {cur.title}</span>}
        <button
          type="button"
          aria-label={open ? t("Hide the cross-references") : t("Show the cross-references")}
          onClick={() => setOpen(!open)}
          style={{
            marginInlineStart: "auto",
            display: "flex",
            alignItems: "center",
            gap: 6,
            border: 0,
            background: "transparent",
            padding: 0,
            cursor: "pointer",
          }}
        >
          <span className="n">{count}</span>
          <Icon name={open ? "down" : "up"} className="sm" />
        </button>
      </div>
      {open &&
        (html ? (
          <div className="scroll es tsk" dir={cur?.rtl ? "rtl" : undefined} style={{ fontSize: 13, lineHeight: 1.9 }}>
            {renderHtml(html, { onRef: onOpen, onRefHover })}
          </div>
        ) : (
          <div className="n">{t("None in {module} for this verse.", { module: cur.title })}</div>
        ))}
    </section>
  );
}

export function DictionaryTab({
  dict,
  setDict,
  onWord,
}: {
  dict: DictAt | null;
  setDict: (d: DictAt | null) => void;
  onWord?: (word: string, rect: DOMRect, where: string) => void;
}) {
  const app = useApp();
  const dicts = orderModules(
    (app.lib?.modules ?? []).filter((m) => m.kind === "dictionary"),
    app.settings.dictionaryOrder,
  );
  const remembered = dicts.find((d) => d.id === (dict?.module ?? app.settings.dictModule))?.id;
  const [module, setModuleState] = useState<string>(remembered ?? dicts[0]?.id ?? "");
  const setModule = (m: string) => {
    setModuleState(m);
    if (m !== app.settings.dictModule) app.set({ dictModule: m });
  };
  const [q, setQ] = useState(dict?.topic ?? "");
  const [topics, setTopics] = useState<string[]>([]);
  const [art, setArt] = useState<Article | null>(null);
  const { onRefHover, preview, hide } = useRefPreview(app.settings.bible);
  const topic = useTopics(art ? module : undefined, art?.topic);
  // Every entry opened joins the trail, so links followed can be walked back.
  const trail = useTrail<{ module: string; topic: string }>((a, b) => a.module === b.module && a.topic === b.topic);
  // A word sent to be searched for fills the box and opens its first match, as Enter would; an entry is opened.
  const enter = useRef(false);
  useEffect(() => {
    if (dict) {
      if (dict.module) setModule(dict.module);
      setQ(dict.topic);
      enter.current = !!dict.search;
      if (!dict.search) trail.visit(dict);
    }
  }, [dict]); // eslint-disable-line react-hooks/exhaustive-deps
  const goTrail = (d: number) => {
    hide();
    const it = trail.go(d);
    if (it) setDict(it);
  };
  // Only the article asked for last is shown: an earlier one can arrive after it.
  const artSeq = useRef(0);
  /** The entry on show, "module/topic", so asking for it again (switchTo below) doesn't fetch it twice. */
  const showing = useRef("");
  const loadArt = (m: string, topic: string, then?: (a: Article | null) => void) => {
    const n = ++artSeq.current;
    api
      .article("dictionary", m, topic)
      .then((a) => {
        if (n === artSeq.current) {
          showing.current = a ? `${m}/${a.topic}` : "";
          setArt(a);
          then?.(a);
        }
      })
      .catch(console.error);
  };
  useEffect(() => {
    if (module && dict && !dict.search && dict.module === module && showing.current !== `${module}/${dict.topic}`)
      loadArt(module, dict.topic);
  }, [dict, module]);
  useEffect(() => {
    if (!module || !q.trim()) {
      setTopics([]);
      return;
    }
    let dead = false;
    const t = window.setTimeout(
      () =>
        api
          .topics("dictionary", module, q.trim(), 40)
          .then((ts) => {
            if (dead) return;
            if (enter.current && ts[0]) {
              enter.current = false;
              setDict({ module, topic: ts[0] });
            } else setTopics(ts);
          })
          .catch(console.error),
      120,
    );
    return () => {
      dead = true;
      window.clearTimeout(t);
    };
  }, [q, module]); // eslint-disable-line react-hooks/exhaustive-deps
  // With a search typed, only the dictionaries that have a matching entry get a pill, as in the commentary tab.
  const [hits, setHits] = useState<Set<string> | null>(null);
  const ids = dicts.map((d) => d.id).join("|");
  useEffect(() => {
    const w = q.trim();
    if (!w) {
      setHits(null);
      return;
    }
    let dead = false;
    const t = window.setTimeout(
      () =>
        Promise.all(
          dicts.map((d) =>
            api.topics("dictionary", d.id, w, 1).then(
              (ts) => ts.length > 0,
              () => false,
            ),
          ),
        ).then((has) => {
          if (!dead) setHits(new Set(dicts.filter((_, i) => has[i]).map((d) => d.id)));
        }),
      // A search in every dictionary: once typing pauses, not on each key.
      300,
    );
    return () => {
      dead = true;
      window.clearTimeout(t);
    };
  }, [q, ids]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = hits ? dicts.filter((d) => hits.has(d.id)) : dicts;
  const others = hits ? dicts.filter((d) => !hits.has(d.id)) : [];
  // The dictionary being searched moves to one with a match when it has none itself.
  useEffect(() => {
    if (hits && shown.length > 0 && !hits.has(module)) setModule(shown[0].id);
  }, [hits]); // eslint-disable-line react-hooks/exhaustive-deps
  // Setting dict loads the article (the effect above).
  const pick = (topic: string) => {
    setDict({ module, topic });
    setTopics([]);
  };
  // Switching dictionary keeps the same topic when it has one.
  const switchTo = (m: ModuleInfo) => {
    setModule(m.id);
    if (art)
      loadArt(m.id, art.topic, (a) => {
        if (a) setDict({ module: m.id, topic: a.topic });
      });
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: 0, flexGrow: 1 }}>
      <div style={{ padding: "10px 18px 0", position: "relative" }}>
        <label className="field">
          <Icon name="search" />
          <input
            value={q}
            placeholder={t("Look up a word or name")}
            aria-label={t("Look up")}
            onChange={(e) => {
              enter.current = false;
              setQ(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && topics[0]) pick(topics[0]);
              else if (e.key === "Escape" && q) {
                e.preventDefault();
                e.stopPropagation();
                setQ("");
              }
            }}
          />
          <ClearButton show={!!q} onClear={() => setQ("")} />
        </label>
        {topics.length > 0 && q !== art?.topic && (
          <div
            className="card"
            style={{
              position: "absolute",
              left: 18,
              right: 18,
              top: 44,
              zIndex: 10,
              maxHeight: 260,
              overflowY: "auto",
              padding: 4,
              boxShadow: "0 10px 30px var(--shadow)",
            }}
          >
            {topics.map((t) => (
              <button key={t} type="button" className="bm" onClick={() => pick(t)}>
                {t}
              </button>
            ))}
          </div>
        )}
      </div>
      <ChipShelf>
        {shown.map((d) => (
          <button key={d.id} type="button" className={`chip ${module === d.id ? "on" : ""}`} title={d.title} onClick={() => switchTo(d)}>
            {d.abbrev}
          </button>
        ))}
        {others.length > 0 && (
          <span className="n" style={{ alignSelf: "center" }} title={others.map((o) => o.title).join(", ")}>
            {t("{n} with nothing here", { n: others.length })}
          </span>
        )}
      </ChipShelf>
      <div className="scroll" style={{ flexGrow: 1, padding: "14px 22px 20px" }}>
        {art ? (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              {(trail.canBack || trail.canForward) && <TrailButtons trail={trail} onGo={goTrail} />}
              <div className="label">{art.title}</div>
            </div>
            <h2 style={{ margin: "0 0 10px", font: "500 26px/1.2 var(--display)" }}>{art.topic}</h2>
            <div
              className="es prose selectable clickwords"
              dir={app.mod("dictionary", module)?.rtl ? "rtl" : undefined}
              {...wordHover}
              onClick={(e) => {
                const w = onWord && wordAt(e);
                if (w) onWord!(w.word, w.rect, `${art.title}, ${art.topic}`);
              }}
            >
              {renderHtml(art.html, {
                onRef: (r) => {
                  hide();
                  app.open({ book: r.book, chapter: r.chapter, verse: r.verse, to: r.to });
                },
                onRefHover,
                onStrongs: app.studyWord,
                topic,
                onTopic: (t) => {
                  hide();
                  pick(t);
                  setQ(t);
                },
              })}
            </div>
          </>
        ) : (
          <div className="empty">{t("Click a word in the text, or type one above.")}</div>
        )}
      </div>
      {preview}
    </div>
  );
}

function NotesTab({ vref, selRef }: { vref: Ref; selRef: Ref | null }) {
  const app = useApp();
  const hits = app.journal.filter((e) => mentionsPassage(e, { book: vref.book, chapter: vref.chapter }));
  const onVerse = hits.filter((e) => mentionsPassage(e, vref));
  const rest = hits.filter((e) => !onVerse.includes(e));
  const target = selRef ?? vref;
  const item = (e: (typeof hits)[number]) => (
    <button
      key={e.id}
      type="button"
      className="bm"
      style={{ flexDirection: "column", alignItems: "flex-start", gap: 2, padding: "10px 12px" }}
      onClick={() => app.startEntry({ openId: e.id })}
    >
      <b style={{ fontSize: 13.5 }}>{e.title || t("Untitled")}</b>
      <span className="n">
        {new Date(e.created).toLocaleDateString(intlLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric" })} ·{" "}
        {e.verses.join(", ")}
      </span>
      <span
        style={{
          font: "400 13.5px/1.45 var(--serif)",
          color: "var(--muted)",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {e.body.replace(/[#>*_\-[\]]/g, "").slice(0, 200)}
      </span>
    </button>
  );
  return (
    <div className="scroll" style={{ flexGrow: 1, padding: "14px 16px" }}>
      <button type="button" className="btn primary" onClick={() => app.startEntry({ verses: [fmtRef(target)] })}>
        <Icon name="plus" />
        {t("New note on {ref}", { ref: fmtRef(target, "short") })}
      </button>
      <div className="label" style={{ padding: "16px 12px 4px" }}>
        {t("On {ref}", { ref: fmtRefUI(vref) })}
      </div>
      {onVerse.length ? (
        onVerse.map(item)
      ) : (
        <div className="n" style={{ padding: "4px 12px" }}>
          {t("No notes on this verse yet.")}
        </div>
      )}
      {rest.length > 0 && (
        <>
          <div className="label" style={{ padding: "16px 12px 4px" }}>
            {t("Elsewhere in {book} {chapter}", { book: bookName(vref.book), chapter: vref.chapter })}
          </div>
          {rest.map(item)}
        </>
      )}
    </div>
  );
}

function MapsTab({ bookN }: { bookN: number }) {
  const app = useApp();
  const refs = (app.lib?.modules ?? []).filter(isMapBook);
  const [all, setAll] = useState<{ module: ModuleInfo; title: string }[]>([]);
  const [cur, setCur] = useState<{ module: string; title: string } | null>(null);
  const [art, setArt] = useState<Article | null>(null);
  // The map shown over the whole window, to zoom into and move around.
  const [full, setFull] = useState<string | null>(null);
  const [showAll, setShowAll] = useState<DOMRect | null>(null);
  // A map's place list cites verses: each opens in the reader, and shows the verse on hover.
  const { onRefHover, preview, hide } = useRefPreview(app.settings.bible);
  const openRef = (r: Ref) => {
    hide();
    setPlace(null);
    setFull(null);
    app.open({ book: r.book, chapter: r.chapter, verse: r.verse, to: r.to }, "read");
  };
  // A place clicked on the map (its image map): a card of its verses.
  const [place, setPlace] = useState<{ place: Place; rect: DOMRect } | null>(null);
  const onPlace = useCallback((p: Place, rect: DOMRect) => setPlace({ place: p, rect }), []);
  useEffect(() => {
    let dead = false;
    Promise.all(
      refs.map((m) =>
        api
          .referenceTitles(m.id)
          .then((ts) => ts.map((title) => ({ module: m, title })))
          .catch(() => []),
      ),
    ).then((x) => {
      if (!dead) setAll(x.flat());
    });
    return () => {
      dead = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.lib]);
  const hint = mapHint(bookN);
  const suggested = all.filter((x) => /map|atlas/i.test(x.module.title) && hint.test(x.title));
  const chosen = cur ?? (suggested[0] ? { module: suggested[0].module.id, title: suggested[0].title } : null);
  useEffect(() => {
    if (!chosen) {
      setArt(null);
      return;
    }
    let dead = false;
    api
      .article("reference", chosen.module, chosen.title)
      .then((a) => {
        if (dead) return;
        setArt(a);
        setPlace(null);
      })
      .catch((e) => {
        console.error(e);
        if (!dead) setArt(null);
      });
    return () => {
      dead = true;
    };
  }, [chosen?.module, chosen?.title]); // eslint-disable-line react-hooks/exhaustive-deps
  // The map's pictures, for the viewer's ← and → when a map has more than one.
  const mapImages = useMemo(() => (art ? Array.from(art.html.matchAll(/<img[^>]+src="(data:image\/[^"]+)"/gi), (m) => m[1]) : []), [art]);
  // Each picture's places, for the full-screen viewer.
  const mapPlaces = useMemo(() => {
    if (!art) return [];
    const doc = new DOMParser().parseFromString(art.html, "text/html");
    return Array.from(doc.querySelectorAll("img"))
      .filter((im) => (im.getAttribute("src") || "").startsWith("data:image/"))
      .map(imagePlaces);
  }, [art]);
  if (!refs.length) return <div className="empty">{t("No maps in your library.")}</div>;
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: 0, flexGrow: 1 }}>
      <div style={{ padding: "12px 18px 0", display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="label">{t("Maps for {book}", { book: bookName(bookN) })}</span>
          <a style={{ marginInlineStart: "auto", fontSize: 12 }} onClick={(e) => setShowAll(e.currentTarget.getBoundingClientRect())}>
            {t("All {n} maps and charts", { n: all.length })}
          </a>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {suggested.slice(0, 6).map((x) => (
            <button
              key={x.module.id + x.title}
              type="button"
              className={`chip ${chosen?.title === x.title && chosen.module === x.module.id ? "on" : ""}`}
              onClick={() => setCur({ module: x.module.id, title: x.title })}
            >
              {x.title}
              <span className="n">{x.module.abbrev.replace(/ Maps?$/, "")}</span>
            </button>
          ))}
          {!suggested.length && <span className="n">{t("No map is suggested for this book. Choose from all maps.")}</span>}
        </div>
      </div>
      <div
        style={{
          margin: "12px 18px 16px",
          position: "relative",
          flexGrow: 1,
          minHeight: 0,
          borderRadius: 10,
          border: "1px solid var(--border)",
          overflow: "auto",
          background: "var(--panel)",
        }}
      >
        {art ? (
          <div className="es" style={{ padding: 8 }}>
            {renderHtml(art.html, { onImage: setFull, onRef: openRef, onRefHover, onPlace, place: full ? null : place?.place })}
          </div>
        ) : (
          <div className="empty">{t("Choose a map.")}</div>
        )}
      </div>
      <div style={{ display: "flex", gap: 6, padding: "0 18px 14px" }}>
        <span className="n" style={{ alignSelf: "center", marginInlineStart: "auto" }}>
          {chosen?.title}
        </span>
      </div>
      {full && art && (
        <ImageViewer
          images={mapImages}
          start={Math.max(0, mapImages.indexOf(full))}
          onClose={() => setFull(null)}
          places={mapPlaces}
          onRef={openRef}
          onRefHover={onRefHover}
        />
      )}
      {place && !full && (
        <PlacePopover place={place.place} anchor={place.rect} onClose={() => setPlace(null)} onRef={openRef} onRefHover={onRefHover} />
      )}
      {showAll && (
        <Popover anchor={showAll} onClose={() => setShowAll(null)} width={360}>
          <div style={{ padding: 6 }}>
            {refs.map((m) => (
              <div key={m.id}>
                <div className="label" style={{ padding: "8px 10px 2px" }}>
                  {m.title}
                </div>
                {all
                  .filter((x) => x.module.id === m.id)
                  .map((x) => (
                    <button
                      key={x.title}
                      type="button"
                      className="bm"
                      onClick={() => {
                        setCur({ module: m.id, title: x.title });
                        setShowAll(null);
                      }}
                    >
                      {x.title}
                    </button>
                  ))}
              </div>
            ))}
          </div>
        </Popover>
      )}
      {preview}
    </div>
  );
}
