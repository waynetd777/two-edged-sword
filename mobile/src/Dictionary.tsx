// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { deviceWord } from "./platform";
import { DICTIONARY_ORDER, nothingHere, orderModules } from "../../src/study";
import { dictionariesWith, dictionaryEmpty, seeTopic, topicIndex as sharedIndex, Topics } from "../../src/dictionary";
import { useEffect, useMemo, useRef, useState } from "react";
import { Ref } from "../../src/bible";
import { tapWord } from "./WordSheet";
import { renderHtml } from "../../src/esword";
import { api, Article, Module, save, saved } from "./api";
import { Icon } from "./icons";
import { Picker } from "./Picker";

// The names an entry answers to, what "See X" links to and which dictionaries have a word are the desktop's (dictionary.ts).
const topics: Topics = (module, prefix, limit) => api.topics("dictionary", module, prefix, limit);
const topicIndex = (module: string) => sharedIndex(module, topics);

/** Words not worth an entry, though a dictionary may have one ("Lord" has; "the" mustn't show). */
const SKIP = new Set(
  "the and that this with unto them they their there then thee thou thy thine have hath shall will said from were which when what into upon also even every them were been being came come made make went more than also have shall these those your ours ours".split(
    " ",
  ),
);

/** The verse's words that have an entry in one of the dictionaries, in the order they come. */
async function verseEntries(text: string, dicts: Module[]): Promise<{ word: string; module: string; topic: string }[]> {
  const idx = await Promise.all(dicts.map((d) => topicIndex(d.id).catch(() => new Map<string, string>())));
  const out: { word: string; module: string; topic: string }[] = [];
  const seen = new Set<string>();
  for (const w of text.match(/[A-Za-z][A-Za-z’'-]+/g) ?? []) {
    const k = w.toLowerCase().replace(/[’']s$/, "");
    if (k.length < 4 || SKIP.has(k) || seen.has(k)) continue;
    for (let i = 0; i < dicts.length; i++) {
      const t = idx[i].get(k);
      if (t) {
        seen.add(k);
        out.push({ word: w, module: dicts[i].id, topic: t });
        break;
      }
    }
  }
  return out;
}

/** Dictionaries: the verse's words with entries, a look-up box, the dictionaries to switch between,
 *  and the entry. In the study sheet (with `text`, the verse) and on its own (Library, Words). */
export function DictionaryPanel({
  modules,
  text,
  start,
  onGo,
  onWordStudy,
}: {
  modules: Module[];
  text?: string;
  start?: string;
  onGo: (r: Ref) => void;
  /** A Strong's number tapped in an entry: Word Study opens on it. */
  onWordStudy?: (num: string) => void;
}) {
  // In the desktop's order (study.ts).
  const dicts = useMemo(
    () =>
      orderModules(
        modules.filter((m) => m.kind === "dictionary"),
        DICTIONARY_ORDER,
      ),
    [modules],
  );
  const [module, setModule] = useState<string>(() => {
    const s = saved<string>("dictionary", "easton");
    return dicts.some((d) => d.id === s) ? s : (dicts[0]?.id ?? "");
  });
  const [q, setQ] = useState(start ?? "");
  const [found, setFound] = useState<string[]>([]);
  const [entry, setEntryRaw] = useState<{ module: string; topic: string } | null>(null);
  /** The entries read before this one, for ‹ Back. */
  const [trail, setTrail] = useState<{ module: string; topic: string }[]>([]);
  /** A dictionary switched to that hasn't the entry being read: "Grace" isn't in Smith's. */
  const [missing, setMissing] = useState<{ topic: string; title: string } | null>(null);
  /** Shows an entry, keeping the one it came from for ‹ Back. */
  const setEntry = (e: { module: string; topic: string } | null, push = true) => {
    setMissing(null);
    if (push && entry && e && (e.module !== entry.module || e.topic !== entry.topic)) setTrail((t) => [...t, entry]);
    if (!e) setTrail([]);
    setEntryRaw(e);
    // The lit dictionary is always the one being read.
    if (e) setModule(e.module);
  };
  const [art, setArt] = useState<Article | null | undefined>(undefined);
  const [suggest, setSuggest] = useState<{ word: string; module: string; topic: string }[] | null>(null);
  const [names, setNames] = useState<Map<string, string> | null>(null);
  const [picking, setPicking] = useState(false);
  /** The dictionaries with something here: the entry being read, or else the verse's words. */
  const [haveIt, setHaveIt] = useState<Set<string>>(new Set());

  useEffect(() => save("dictionary", module), [module]);
  useEffect(() => {
    if (!module) return;
    topicIndex(module)
      .then(setNames)
      .catch(() => setNames(null));
  }, [module]);
  // The verse's words with entries, again for each verse.
  useEffect(() => {
    if (text === undefined) return;
    let live = true;
    setSuggest(null);
    setEntryRaw(null);
    setTrail([]);
    setMissing(null);
    verseEntries(text, dicts).then((s) => live && setSuggest(s));
    return () => {
      live = false;
    };
  }, [text, dicts]);
  const lookingAt = entry?.topic ?? missing?.topic ?? null;
  useEffect(() => {
    let live = true;
    if (lookingAt)
      Promise.all(
        dicts.map((d) =>
          topicIndex(d.id).then(
            (n) => (n.has(lookingAt.toLowerCase()) ? d.id : null),
            () => null,
          ),
        ),
      ).then((ids) => live && setHaveIt(new Set(ids.filter((x): x is string => !!x))));
    else setHaveIt(new Set((suggest ?? []).map((x) => x.module)));
    return () => {
      live = false;
    };
  }, [lookingAt, suggest, dicts]);
  // Typing: the dictionary's entries starting with it.
  useEffect(() => {
    const w = q.trim();
    if (!w || !module) return setFound([]);
    let live = true;
    const t = setTimeout(
      () =>
        api
          .topics("dictionary", module, w, 40)
          .then((r) => live && setFound(r))
          .catch(() => live && setFound([])),
      120,
    );
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q, module]);
  // Typing: the dictionaries with an entry starting with it, once typing pauses; the one being searched moves
  // to the first that has one when it has none itself, as on the desktop.
  const [hits, setHits] = useState<Set<string> | null>(null);
  const ids = dicts.map((d) => d.id).join("|");
  useEffect(() => {
    const w = q.trim();
    if (!w) return setHits(null);
    let live = true;
    const t = setTimeout(
      () =>
        dictionariesWith(
          dicts.map((d) => d.id),
          w,
          topics,
        ).then((h) => live && setHits(h)),
      300,
    );
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q, ids]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const first = hits && dicts.find((d) => hits.has(d.id));
    if (first && !hits.has(module)) setModule(first.id);
  }, [hits]); // eslint-disable-line react-hooks/exhaustive-deps
  // A start word (from Words): straight to its entry when the dictionary has one (a plural under its
  // singular), the box cleared as when an entry is chosen from the list.
  const started = useRef(false);
  useEffect(() => {
    if (!start || !names || started.current) return;
    const t = names.get(start.toLowerCase());
    if (!t) return;
    started.current = true;
    setEntry({ module, topic: t });
    setQ("");
    setFound([]);
  }, [start, names]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!entry) return;
    let live = true;
    setArt(undefined);
    api
      .article("dictionary", entry.module, entry.topic)
      .then((a) => live && setArt(a))
      .catch(() => live && setArt(null));
    return () => {
      live = false;
    };
  }, [entry?.module, entry?.topic]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!dicts.length)
    return <p className="empty">No dictionaries on this {deviceWord}. The Library has Easton's, ISBE, Smith's and more.</p>;
  const open = (m: string, topic: string) => {
    setEntry({ module: m, topic });
    setQ("");
    setFound([]);
  };
  // Switching dictionary keeps the entry when the other one has it too, and says so when it hasn't.
  const switchTo = (id: string) => {
    setModule(id);
    const was = entry ?? (missing ? { module: "", topic: missing.topic } : null);
    if (!was) return;
    topicIndex(id).then((n) => {
      const t = n.get(was.topic.toLowerCase());
      if (t) setEntry({ module: id, topic: t }, false);
      else {
        // ‹ Back returns to the entry being read, in its own dictionary.
        if (entry) setTrail((tr) => [...tr, entry]);
        setEntryRaw(null);
        setMissing({ topic: was.topic, title: dicts.find((d) => d.id === id)?.title ?? "this dictionary" });
      }
    });
  };
  /** ‹ Back: the entry before, or where it all started (the verse's words, or the look-up). */
  const back = () => {
    setMissing(null);
    const prev = trail[trail.length - 1];
    setTrail((t) => t.slice(0, -1));
    setEntryRaw(prev ?? null);
    if (prev) setModule(prev.module);
  };
  const backLabel = trail.length
    ? "‹ Back"
    : text !== undefined && (suggest?.length ?? 0) > 0
      ? "‹ This verse's words"
      : "‹ Look up another";
  const title = dicts.find((d) => d.id === entry?.module)?.title;
  const current = dicts.find((d) => d.id === module);
  const typed = q.trim();
  const others = typed && hits ? dicts.length - hits.size : 0;

  return (
    <>
      <label className="filter" style={{ margin: "0 0 10px" }}>
        <Icon name="search" size={15} />
        <input
          type="search"
          placeholder="Look up a word or name"
          aria-label="Look up a word or name"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && found[0] && open(module, found[0])}
          autoCorrect="off"
          autoCapitalize="off"
        />
      </label>
      <div className="chooser" style={{ padding: "0 0 10px" }}>
        <button className="pill" onClick={() => setPicking(true)} aria-label={`Dictionary: ${current?.title ?? ""}. Choose another`}>
          {current?.abbrev || current?.title || module}
          <Icon name="down" size={14} />
        </button>
        {typed
          ? others > 0 && <span className="m">{nothingHere(others)}</span>
          : (entry || missing) &&
            dicts.length > 1 && <span className="m">{haveIt.size === 1 ? "1 has this entry" : `${haveIt.size} have this entry`}</span>}
      </div>
      {picking && (
        <Picker
          heading="Dictionaries"
          noun="dictionaries"
          starsKey="dictStars"
          starred={["easton"]}
          items={dicts.map((d) => ({ id: d.id, title: d.title, abbrev: d.abbrev, has: (typed && hits ? hits : haveIt).has(d.id) }))}
          module={module}
          hasLabel={
            typed && hits
              ? `With entries starting “${typed}”`
              : lookingAt
                ? `With “${lookingAt}”`
                : text !== undefined
                  ? "With this verse's words"
                  : "Dictionaries"
          }
          noneLabel={(typed && hits) || lookingAt || text !== undefined ? "The others" : "Dictionaries"}
          emptyLabel={
            typed && hits
              ? `No dictionary has an entry starting “${typed}”.`
              : lookingAt
                ? `None of your dictionaries has “${lookingAt}”.`
                : "None has an entry for this verse's words."
          }
          onPick={(id) => {
            switchTo(id);
            setPicking(false);
          }}
          onClose={() => setPicking(false)}
        />
      )}

      {q.trim() ? (
        found.length ? (
          <div className="list">
            {found.map((t) => (
              <button key={t} className="row" onClick={() => open(module, t)}>
                <span className="grow">{t}</span>
              </button>
            ))}
          </div>
        ) : (
          // A dictionary with a match is moved to (above), so this is while that's found out, when none has, or after choosing one that hasn't.
          <p className="empty">
            {!hits
              ? "Looking…"
              : hits.size
                ? `Nothing in ${current?.title ?? "this dictionary"} starts “${typed}”.`
                : `No dictionary has an entry starting “${typed}”.`}
          </p>
        )
      ) : missing ? (
        <>
          <button className="link" style={{ marginBottom: 8, fontSize: 13 }} onClick={back}>
            {backLabel}
          </button>
          <p className="empty">
            “{missing.topic}” isn't in {missing.title}.
          </p>
        </>
      ) : entry ? (
        art === undefined ? (
          <p className="empty">Opening…</p>
        ) : !art ? (
          <p className="empty">This entry couldn't be read.</p>
        ) : (
          <>
            <button className="link" style={{ marginBottom: 8, fontSize: 13 }} onClick={back}>
              {backLabel}
            </button>
            <p className="label">{title}</p>
            <h3 className="entry-title">{art.topic}</h3>
            <div className="prose" onClick={tapWord(title ?? "Dictionary")}>
              {renderHtml(art.html, {
                onRef: onGo,
                onStrongs: onWordStudy,
                // "See X" links to X's entry, but not to the entry being read.
                topic: seeTopic(names, art.topic),
                onTopic: (t) => setEntry({ module: entry.module, topic: t }),
              })}
            </div>
          </>
        )
      ) : text !== undefined ? (
        suggest === null ? (
          <p className="empty">Looking for this verse's words…</p>
        ) : suggest.length ? (
          <>
            <p className="label">In this verse</p>
            <div className="chips wrap">
              {suggest.map((s) => (
                <button key={s.word + s.module} className="chip" onClick={() => open(s.module, s.topic)}>
                  {s.topic}
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className="empty">No word in this verse has an entry. Look one up above.</p>
        )
      ) : (
        <p className="empty">{dictionaryEmpty("Tap")}</p>
      )}
    </>
  );
}

/** The dictionaries over everything: from the Library's Read, or Words' look-up. */
export function DictionarySheet({
  modules,
  start,
  onGo,
  onWordStudy,
  onClose,
}: {
  modules: Module[];
  start?: string;
  onGo: (r: Ref) => void;
  onWordStudy?: (num: string) => void;
  onClose: () => void;
}) {
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <section className="sheet tall" aria-label="Dictionaries">
        <div className="grab" onClick={onClose}>
          <span />
        </div>
        <div className="shead">
          <h2 style={{ flex: 1 }}>Dictionaries</h2>
          <button className="done" onClick={onClose}>
            Done
          </button>
        </div>
        <div className="sbody">
          <DictionaryPanel modules={modules} start={start} onGo={onGo} onWordStudy={onWordStudy} />
        </div>
      </section>
    </>
  );
}
