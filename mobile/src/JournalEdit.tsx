// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The journal on the phone: a simple editor for an entry (its title, links, tags and text, as Markdown),
// the list of entries under More, and the list of a verse's entries that the note button opens (Read.tsx).
// Entries are the desktop's own, kept in journal.ts and synced with it; their words, dates, months, tags
// and links are the desktop's too (src/entries.ts). Only the layout is the phone's.

import { type CSSProperties, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { fmtRef, parseRef, Ref } from "../../src/bible";
import { fmtRefUI } from "../../src/booknames";
import { bidiIsolate, getLang, intlLocale, pn, t, textDir } from "../../src/i18n";
import { MdFormat, mdFormat, mdToHtml } from "../../src/md";
import { Icon } from "./icons";
import { Entry, entriesOn, journal, nowLocal, useJournal, useJournalError } from "./journal";
import {
  byMonth,
  entryListDate,
  entryLongDate,
  entryMatches,
  entryMonth,
  entryParas,
  entryPreview,
  entrySpoken,
  entryWords,
  JOURNAL_TEXT,
  linkTarget,
  newEntry as blankEntry,
  tagCounts,
  tagOf,
  tagOptions,
  tagsByUse,
  toKeep,
  withLink,
} from "../../src/entries";
import type { Module } from "./api";
import { scrollToThird, speechBlocks } from "../../src/dom";
import { Box, useSaidWord } from "./saidWord";
import { MiniPlayer } from "./MiniPlayer";
import { player, usePlayer } from "./player";

// ---------- which entry is open: one editor for the whole app (App.tsx) ----------

/** A new entry's start: what it's on (verses or a book's paragraphs, as labels), and for a book's
 *  paragraphs a title and the text quoted (passage.ts noteOf). */
type Start = { verses: string[]; title?: string; body?: string };
type Editing = { id: string } | { start: Start } | null;
let editing: Editing = null;
const editWatchers = new Set<() => void>();
const setEditing = (e: Editing) => {
  editing = e;
  editWatchers.forEach((w) => w());
};
/** Opens an entry, or a new one (on a verse, when given). */
export const openEntry = (id: string) => setEditing({ id });
export const newEntry = (verse?: Ref) => setEditing({ start: { verses: verse ? [fmtRef(verse)] : [] } });
/** A new entry on a passage chosen, as passage.ts's noteOf starts it (the desktop's the same). */
export const newEntryWith = (start: Start) => setEditing({ start });

/** An entry's date with its year, for the search's results (Search.tsx). */
export { entryDate } from "../../src/entries";

/** A book's chapter to open, at a paragraph when the link names one. */
type DocAt = { module: string; chapter: string; para?: number };

/** The editor, over everything, while an entry is open. */
export function JournalHost({ modules, onGo, onDoc }: { modules: Module[]; onGo: (r: Ref) => void; onDoc: (d: DocAt) => void }) {
  const e = useSyncExternalStore(
    (f) => {
      editWatchers.add(f);
      return () => {
        editWatchers.delete(f);
      };
    },
    () => editing,
  );
  if (!e) return null;
  return (
    <JournalEdit
      key={"id" in e ? e.id : `new-${e.start.verses.join(",")}`}
      id={"id" in e ? e.id : undefined}
      start={"start" in e ? e.start : undefined}
      onClose={() => setEditing(null)}
      modules={modules}
      onGo={(r) => {
        setEditing(null);
        onGo(r);
      }}
      onDoc={(d) => {
        setEditing(null);
        onDoc(d);
      }}
    />
  );
}

/** How much of the screen the keyboard covers, so the editor can scroll its text clear of it. */
function useKeyboardHeight() {
  const [h, setH] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const f = () => setH(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
    vv.addEventListener("resize", f);
    vv.addEventListener("scroll", f);
    return () => {
      vv.removeEventListener("resize", f);
      vv.removeEventListener("scroll", f);
    };
  }, []);
  return h;
}

/** The formatting buttons over the text: what each writes is Markdown, as the desktop's toolbar keeps it (md.ts). */
const FORMATS: { kind: MdFormat; label: string; face: string; style?: CSSProperties }[] = [
  { kind: "bold", label: "Bold", face: "B", style: { fontWeight: 700 } },
  { kind: "italic", label: "Italic", face: "I", style: { fontStyle: "italic", fontFamily: "var(--read)" } },
  { kind: "heading", label: "Heading", face: "H" },
  { kind: "quote", label: "Quote", face: "”", style: { fontFamily: "var(--read)", fontSize: 22, lineHeight: 1 } },
  { kind: "list", label: "Bulleted list", face: "•" },
];

/** Text put into HTML. */
const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** The interface language's locale for an entry's dates; none in English, which words them as every device does (entries.ts). */
const dateLocale = () => (getLang() === "en" ? undefined : intlLocale());

/** A text box as tall as its text, so the page scrolls rather than the box. */
function grow(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}

function JournalEdit({
  id,
  start,
  modules,
  onClose,
  onGo,
  onDoc,
}: {
  id?: string;
  start?: Start;
  modules: Module[];
  onClose: () => void;
  onGo: (r: Ref) => void;
  onDoc: (d: DocAt) => void;
}) {
  // A new entry is only kept once something is written in it.
  const [entry, setEntry] = useState<Entry>(() => {
    const was = id ? journal.find(id) : undefined;
    if (was) return was;
    return blankEntry(start);
  });
  const isNew = useRef(!id || !journal.find(id));
  // An entry opens to read, formatted as the desktop shows it; a new one opens to write.
  const [editing, setEditing] = useState(isNew.current);
  const [adding, setAdding] = useState("");
  const [addErr, setAddErr] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const keyboard = useKeyboardHeight();
  const body = useRef<HTMLTextAreaElement>(null);

  const timer = useRef<number | undefined>(undefined);
  const latest = useRef(entry);
  latest.current = entry;
  /** Changed since it was last kept. */
  const dirty = useRef(false);
  const keep = () => {
    window.clearTimeout(timer.current);
    if (!dirty.current) return;
    // Saved as the desktop saves it (entries.ts): not while nothing is written, "Untitled" with no title.
    const e = toKeep(latest.current);
    if (!e) return;
    isNew.current = false;
    dirty.current = false;
    journal.save(e);
  };
  const change = (p: Partial<Entry>) => {
    setEntry((e) => ({ ...e, ...p, updated: nowLocal() }));
    dirty.current = true;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(keep, 700);
  };
  // Kept when the editor closes, however it closes; and written at once when the app goes to the
  // background, where it may be closed without another word.
  useEffect(() => {
    const away = (ev: Event) => {
      if (ev.type === "visibilitychange" && document.visibilityState === "visible") return;
      keep();
      journal.flush().catch(() => {});
    };
    document.addEventListener("visibilitychange", away);
    window.addEventListener("pagehide", away);
    return () => {
      document.removeEventListener("visibilitychange", away);
      window.removeEventListener("pagehide", away);
      keep();
    };
  }, []);
  // Writing starts in the text.
  useEffect(() => {
    if (!editing) return;
    grow(body.current);
    if (isNew.current) setTimeout(() => body.current?.focus(), 350);
  }, [editing]);

  const addVerse = () => {
    const r = parseRef(adding.trim());
    if (!r) {
      setAddErr(true);
      return;
    }
    const v = fmtRef(r);
    if (!entry.verses.includes(v)) change({ verses: withLink(entry.verses, v) });
    setAdding("");
    setAddErr(false);
  };
  // A link opens what it names, as on the desktop (entries.ts): a passage, or a book at its paragraph.
  const go = (v: string) => {
    const to = linkTarget(v, modules);
    if (!to) return;
    if ("ref" in to) onGo(to.ref);
    else onDoc({ module: to.doc.module.id, chapter: to.doc.chapter, para: to.doc.para });
  };
  // Tags: added from what's typed (the journal's own tags offered, most used first, as the desktop
  // offers them) and taken off, through the entry's own save.
  const all = useJournal();
  const [tagging, setTagging] = useState("");
  const offered = useMemo(
    () => (editing && tagging.trim() ? tagOptions(tagging, [], tagCounts(all), entry.tags) : []),
    [editing, tagging, all, entry.tags],
  );
  const addTag = (tag: string) => {
    if (tag) change({ tags: withLink(entry.tags, tag) });
    setTagging("");
  };
  const words = entryWords(entry.body);
  // A formatting button: its Markdown put on what's chosen in the text (md.ts), which stays chosen.
  const chosen = useRef<{ from: number; to: number } | null>(null);
  const format = (kind: MdFormat) => {
    const el = body.current;
    if (!el) return;
    const f = mdFormat(entry.body, el.selectionStart, el.selectionEnd, kind);
    chosen.current = { from: f.from, to: f.to };
    change({ body: f.text });
  };
  useEffect(() => {
    const el = body.current;
    const c = chosen.current;
    chosen.current = null;
    if (!el || !c) return;
    grow(el);
    el.focus();
    el.setSelectionRange(c.from, c.to);
  }, [entry.body]);
  const html = useMemo(() => (editing ? "" : mdToHtml(entry.body)), [editing, entry.body]);
  const journalError = useJournalError();

  // Listen: the entry read aloud, its title and then each paragraph, as the desktop reads it
  // (entries.ts entryParas); the paragraph tinted, the word marked and both kept in view as in a book.
  const pl = usePlayer();
  const listening = pl.on && pl.doc?.module === "journal" && pl.doc.id === entry.id;
  const prose = useRef<HTMLDivElement>(null);
  const listen = () => {
    if (listening) return pl.paused ? player.resume() : player.pause();
    const paras = entryParas(entry.body);
    if (paras.length) void player.playJournal({ id: entry.id, title: entrySpoken(entry) }, paras);
  };
  // Stopped when the entry is closed or written in: reading belongs to the entry on the screen.
  const stopHere = () => {
    const s = player.get();
    if (s.on && s.doc?.module === "journal" && s.doc.id === entry.id) player.stop();
  };
  useEffect(() => stopHere, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Read on into the next entry (Settings › Listen): that one is shown, as on the desktop.
  const wasListening = useRef(false);
  useEffect(() => {
    if (listening) wasListening.current = true;
    else if (wasListening.current && pl.on && pl.doc?.module === "journal" && pl.doc.id) {
      keep();
      openEntry(pl.doc.id);
    }
  }, [listening, pl.on, pl.doc?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // The paragraph being read: tinted as a book's is, by a box drawn behind the text (the entry's HTML
  // isn't React's to change), and brought a third of the way down.
  const read = useRef<HTMLDivElement>(null);
  const blockAt = () => (listening && prose.current ? speechBlocks(prose.current)[pl.verse - 1] : undefined);
  const [tint, setTint] = useState<Box | null>(null);
  useEffect(() => {
    const block = blockAt();
    const o = read.current?.getBoundingClientRect();
    const b = block?.getBoundingClientRect();
    setTint(b && o ? { left: b.left - o.left - 6, top: b.top - o.top - 2, width: b.width + 12, height: b.height + 4 } : null);
    if (block && !pl.paused) scrollToThird(block);
  }, [listening, pl.verse]); // eslint-disable-line react-hooks/exhaustive-deps
  // ...and its word, marked and followed as in a book (saidWord.ts).
  const { said, behind } = useSaidWord(
    () => ({ el: blockAt(), behindFrom: read.current, overFrom: read.current }),
    listening ? pl.at : undefined,
    [listening, pl.verse],
  );

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <section className="jedit" aria-label={t("Journal entry")}>
        {/* Centred, not on the text's baseline: the speaker is an icon, which has none of its own. */}
        <div className="shead" style={{ alignItems: "center" }}>
          <span className="m" style={{ flex: 1 }}>
            {words ? pn(words, "{n} word", "{n} words") : ""}
          </span>
          {!editing && entry.body.trim() && (
            <button
              className={`ibtn ${listening && !pl.paused ? "on" : ""}`}
              style={{ marginRight: 8 }}
              aria-label={listening ? (pl.paused ? t("Play") : t("Pause")) : t("Listen to this entry")}
              onClick={listen}
            >
              <Icon name="speaker" size={22} />
            </button>
          )}
          {!editing && (
            <button
              className="done"
              style={{ marginRight: 12 }}
              onClick={() => {
                stopHere();
                setEditing(true);
              }}
            >
              {t("Edit")}
            </button>
          )}
          <button className="done" onClick={onClose}>
            {t("Done")}
          </button>
        </div>
        <div className="jbody" style={{ paddingBottom: `calc(${keyboard ? `${keyboard}px` : "var(--bottom)"} + 16px)` }}>
          {journalError && (
            <p className="m" role="alert" style={{ color: "var(--red)", margin: "0 0 10px", overflowWrap: "anywhere" }}>
              {journalError}
            </p>
          )}
          <span className="label jdate">{entryLongDate(entry.created, dateLocale())}</span>
          {editing ? (
            <input
              className="jtitle"
              dir={entry.title ? "auto" : undefined}
              placeholder={t(JOURNAL_TEXT.title)}
              aria-label={t(JOURNAL_TEXT.title)}
              value={entry.title}
              onChange={(e) => change({ title: e.target.value })}
            />
          ) : (
            <h2 className="jtitle" dir="auto">
              {entry.title || t(JOURNAL_TEXT.untitled)}
            </h2>
          )}
          <div className="jverses">
            <span className="m">{entry.verses.length ? t(JOURNAL_TEXT.linked) : t(JOURNAL_TEXT.notLinked)}</span>
            {entry.verses.map((v) => (
              <span key={v} className="jverse">
                <button className="go" style={editing ? undefined : { paddingRight: 12 }} onClick={() => go(v)}>
                  <bdi>{v}</bdi>
                </button>
                {editing && (
                  <button
                    className="x"
                    aria-label={t("Unlink {ref}", { ref: bidiIsolate(v) })}
                    onClick={() => change({ verses: entry.verses.filter((x) => x !== v) })}
                  >
                    ✕
                  </button>
                )}
              </span>
            ))}
            {editing && (
              <span className={`jadd ${addErr ? "bad" : ""}`}>
                <input
                  placeholder={t("Add a verse")}
                  aria-label={t("Add a verse, like John 3:16")}
                  value={adding}
                  enterKeyHint="done"
                  onChange={(e) => {
                    setAdding(e.target.value);
                    setAddErr(false);
                  }}
                  onKeyDown={(e) => e.key === "Enter" && addVerse()}
                />
                {adding.trim() && (
                  <button aria-label={t("Add")} onClick={addVerse}>
                    +
                  </button>
                )}
              </span>
            )}
          </div>
          {(editing || entry.tags.length > 0) && (
            <div className="jverses">
              {entry.tags.map((tag) =>
                editing ? (
                  <button
                    key={tag}
                    className="jtag"
                    aria-label={t("Remove {name}", { name: `#${tag}` })}
                    onClick={() => change({ tags: entry.tags.filter((x) => x !== tag) })}
                  >
                    <bdi>#{tag}</bdi>
                    <span className="x" aria-hidden="true">
                      ✕
                    </span>
                  </button>
                ) : (
                  <span key={tag} className="jtag">
                    <bdi>#{tag}</bdi>
                  </span>
                ),
              )}
              {editing && (
                <span className="jadd">
                  <input
                    placeholder={t("Add a tag")}
                    aria-label={t("Add a tag")}
                    dir={tagging ? "auto" : undefined}
                    value={tagging}
                    enterKeyHint="done"
                    autoCapitalize="none"
                    autoCorrect="off"
                    onChange={(e) => setTagging(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addTag(tagOf(tagging))}
                  />
                  {tagging.trim() && (
                    <button aria-label={t("Add")} onClick={() => addTag(tagOf(tagging))}>
                      +
                    </button>
                  )}
                </span>
              )}
            </div>
          )}
          {offered.length > 0 && (
            <div className="chips wrap" style={{ margin: 0 }} role="group" aria-label={t("Tags")}>
              {offered.map((o) => (
                <button key={o.tag} className="chip" onClick={() => addTag(o.tag)}>
                  {o.add ? t("New tag #{tag}", { tag: bidiIsolate(o.tag) }) : <bdi>#{o.tag}</bdi>}
                </button>
              ))}
            </div>
          )}
          {editing && (
            <div className="jbar" role="toolbar" aria-label={t("Formatting")}>
              {FORMATS.map((f) => (
                <button
                  key={f.kind}
                  aria-label={t(f.label)}
                  style={f.style}
                  // The text keeps the focus (and the keyboard stays up) while a button is tapped.
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => format(f.kind)}
                >
                  {f.face}
                </button>
              ))}
            </div>
          )}
          {editing ? (
            <textarea
              ref={body}
              className="jtext"
              dir={entry.body ? "auto" : undefined}
              placeholder={t(JOURNAL_TEXT.write)}
              aria-label={t("Entry")}
              value={entry.body}
              onChange={(e) => {
                change({ body: e.target.value });
                grow(e.target);
              }}
            />
          ) : (
            <div ref={read} className="jread">
              {/* Behind the text: the paragraph's tint, then the word's box over it. */}
              {tint && <span className="jtint" style={tint} aria-hidden="true" />}
              {behind.map((b, j) => (
                <span key={j} className="saidbg" style={b} aria-hidden="true" />
              ))}
              {said && (
                <span
                  className="said saidbox"
                  aria-hidden="true"
                  style={{ left: said.left, top: said.top, minWidth: said.width, height: said.height, font: said.font }}
                >
                  {said.text}
                </span>
              )}
              <div
                ref={prose}
                className="prose jprose"
                // The entry's own direction (each paragraph its own, styles.css), whatever the interface's.
                dir={textDir(`${entry.title} ${entry.body}`)}
                // The desktop's own Markdown (md.ts): its highlights, headings, quotes and lists, and verse
                // references as links.
                dangerouslySetInnerHTML={{ __html: html || `<p class='m'>${escapeHtml(t("Nothing written yet."))}</p>` }}
                onClick={(e) => {
                  const a = (e.target as HTMLElement).closest("a.ref") as HTMLElement | null;
                  if (!a?.dataset.ref) return;
                  try {
                    onGo(JSON.parse(a.dataset.ref) as Ref);
                  } catch {
                    /* not a reference */
                  }
                }}
              />
            </div>
          )}
          {editing &&
            !isNew.current &&
            (deleting ? (
              <div className="actions" style={{ marginTop: 8 }}>
                <button className="secondary" onClick={() => setDeleting(false)}>
                  {t("Keep")}
                </button>
                <button
                  className="primary danger"
                  onClick={() => {
                    window.clearTimeout(timer.current);
                    isNew.current = true; // nothing to keep on closing
                    latest.current = { ...latest.current, title: "", body: "" };
                    journal.remove(entry.id);
                    onClose();
                  }}
                >
                  {t("Delete entry")}
                </button>
              </div>
            ) : (
              <button className="fold jdel" onClick={() => setDeleting(true)}>
                {t("Delete this entry")}
              </button>
            ))}
        </div>
        {/* Its controls while it's read, as under a book. */}
        {listening && (
          <div style={{ flex: "none", paddingBottom: "var(--bottom)" }}>
            <MiniPlayer />
          </div>
        )}
      </section>
    </>
  );
}

/** A row for an entry in a list, as the desktop's list shows it: its title, its date and links, and
 *  its first words. */
function EntryRow({ e, onOpen }: { e: Entry; onOpen: () => void }) {
  const peek = entryPreview(e);
  return (
    <button className="row jrow" onClick={onOpen}>
      {/* Laid out in the direction of the entry's own words, whatever the interface's. */}
      <span
        className="grow"
        dir={textDir(`${e.title} ${peek}`)}
        style={{ display: "flex", flexDirection: "column", minWidth: 0, gap: 2, textAlign: "start" }}
      >
        <span className="t">{e.title || t(JOURNAL_TEXT.untitled)}</span>
        <span className="m">
          <bdi>{entryListDate(e.created, dateLocale())}</bdi>
          {e.verses.length ? (
            <>
              {" · "}
              <bdi>{e.verses.join(", ")}</bdi>
            </>
          ) : null}
        </span>
        {peek && <span className="p">{peek}</span>}
      </span>
      <span className="m">›</span>
    </button>
  );
}

/** The verse's entries, in the panel the note button opens, and a new one. */
export function VerseNotes(
  p: { at: Ref; onNew?: () => void; onClose: () => void } | { entries: Entry[]; name: string; onNew: () => void; onClose: () => void },
) {
  const all = useJournal();
  // A verse's entries, or (a book's paragraph) the entries given, with what makes a new one.
  const es = "at" in p ? entriesOn(all, p.at) : p.entries;
  const name = "at" in p ? fmtRefUI(p.at) : p.name;
  const onClose = p.onClose;
  const makeNew = () => (p.onNew ? p.onNew() : "at" in p && newEntry(p.at));
  return (
    <div className="notestrip" role="group" aria-label={t("Journal entries on {name}", { name: bidiIsolate(name) })}>
      <div className="list">
        {es.map((e) => (
          <EntryRow
            key={e.id}
            e={e}
            onOpen={() => {
              onClose();
              openEntry(e.id);
            }}
          />
        ))}
      </div>
      <button
        className="row jnew"
        onClick={() => {
          onClose();
          makeNew();
        }}
      >
        <Icon name="plus" size={18} />
        <span className="grow">{t("New entry on {name}", { name: bidiIsolate(name) })}</span>
      </button>
    </div>
  );
}

/** How many entries the list draws at first, and how many more each "Show more" adds: a long journal
 *  drawn whole makes the phone slow. */
const PAGE = 200;

/** The whole journal, newest first under its months, under More. */
export function JournalList() {
  const all = useJournal();
  // The journal couldn't be read (set aside) or saved: said over the list too, not only in an entry.
  const journalError = useJournalError();
  const [q, setQ] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [max, setMax] = useState(PAGE);
  // The tags to filter by, most used first, as on the desktop (entries.ts).
  const tags = useMemo(() => tagsByUse(tagCounts(all)), [all]);
  // A tag that's no longer on any entry filters nothing.
  const chosen = tag && tags.includes(tag) ? tag : null;
  // Searched as the desktop searches (entries.ts): the title, #tags, links and the text without its Markdown.
  const shown = useMemo(() => all.filter((e) => (!chosen || e.tags.includes(chosen)) && entryMatches(e, q)), [all, q, chosen]);
  const months = useMemo(() => byMonth(shown.slice(0, max)), [shown, max]);
  return (
    <>
      {journalError && (
        <p className="m" role="alert" style={{ color: "var(--red)", margin: "0 0 10px", overflowWrap: "anywhere" }}>
          {journalError}
        </p>
      )}
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <label className="filter" style={{ flex: 1, margin: 0 }}>
          <Icon name="search" size={15} />
          <input
            dir={q ? "auto" : undefined}
            placeholder={t(JOURNAL_TEXT.filter)}
            aria-label={t(JOURNAL_TEXT.filterLabel)}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setMax(PAGE);
            }}
          />
        </label>
        <button className="primary" style={{ flex: "none", padding: "0 16px" }} onClick={() => newEntry()}>
          {t("New")}
        </button>
      </div>
      {tags.length > 0 && (
        <div className="chips" style={{ marginBottom: 12 }} role="group" aria-label={t("Tags")}>
          <button className={`chip ${!chosen ? "on" : ""}`} aria-pressed={!chosen} onClick={() => setTag(null)}>
            {t(JOURNAL_TEXT.allTags)}
          </button>
          {tags.map((tg) => (
            <button
              key={tg}
              className={`chip ${chosen === tg ? "on" : ""}`}
              aria-pressed={chosen === tg}
              onClick={() => {
                setTag(chosen === tg ? null : tg);
                setMax(PAGE);
              }}
            >
              <bdi>#{tg}</bdi>
            </button>
          ))}
        </div>
      )}
      {!all.length ? (
        <p className="empty">
          {t(
            "No entries yet. Tap the note button under a verse to write one, or New here. Entries from the journal on your computer come over when you sync.",
          )}
        </p>
      ) : !shown.length ? (
        <p className="empty">{t(JOURNAL_TEXT.noMatch)}</p>
      ) : (
        months.map((m, i) => (
          <div key={i} className="jmonth">
            <p className="label">{dateLocale() ? entryMonth(m.entries[0].created, dateLocale()) : m.month}</p>
            <div className="card flush jlist">
              {m.entries.map((e) => (
                <EntryRow key={e.id} e={e} onOpen={() => openEntry(e.id)} />
              ))}
            </div>
          </div>
        ))
      )}
      {shown.length > max && (
        <>
          <p className="m" style={{ textAlign: "center", margin: "0 0 8px" }}>
            {pn(shown.length, "The newest {max} of {n} shown.", "The newest {max} of {n} shown.", { max })}
          </p>
          <button className="secondary" style={{ width: "100%" }} onClick={() => setMax(max + PAGE)}>
            {t("Show more")}
          </button>
        </>
      )}
    </>
  );
}
