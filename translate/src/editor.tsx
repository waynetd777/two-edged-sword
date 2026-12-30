// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The translation page: the app in English beside the app in the language being translated, and
// under them the string chosen in either, with its translation to check or change. Work is kept in
// this browser (drafts.ts) and downloaded as a file that tools/dictcheck.py apply puts in the repo.
//
// ?lang=af&screen=settings&key=Language opens the page there.

import { StrictMode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { type Entry, isRtl, type Lang, LANGS, type PluralForms } from "../../src/i18n";
import { DICTS } from "../../src/lang/index.ts";
import en from "../../src/lang/en.ts";
import phoneApp from "../../src/lang/en/phoneApp.ts";
import phoneQuiet from "../../src/lang/en/phoneQuiet.ts";
import phoneRead from "../../src/lang/en/phoneRead.ts";
import phoneStudy from "../../src/lang/en/phoneStudy.ts";
import { examples, faithProblems, type FaithWord, faithWords, type Form, formsOf, problems } from "./check";
import { type Draft, loadDraft, saveDraft, type Status, status } from "./drafts";
import type { FromFrame, Side, ToFrame } from "./messages";
import { GROUPS, SCREENS } from "./screens";
import "./editor.css";

const url = new URLSearchParams(location.search);
const TARGETS = LANGS.filter((l) => l.id !== "en" && DICTS[l.id]);
const inEnglish = new Intl.DisplayNames(["en"], { type: "language" });
// The phone app's own strings aren't in the desktop app, so nobody could see them here.
const PHONE = { ...phoneApp, ...phoneQuiet, ...phoneRead, ...phoneStudy };
const KEYS = Object.keys(en).filter((k) => !(k in PHONE));
/** The app's window, before it's scaled to fit. */
const WIDTH = 1100;

const STATUS: Record<Status, string> = {
  todo: "Not checked yet",
  same: "Still in English",
  changed: "Changed by you",
  ok: "Checked by you",
};

const text = (e: Entry | undefined) => (typeof e === "string" ? e : (e?.other ?? ""));

function Frame({
  side,
  lang,
  screen,
  frame,
  onLoad,
}: {
  side: Side;
  lang: Lang;
  screen: string;
  frame: React.RefObject<HTMLIFrameElement | null>;
  onLoad: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: WIDTH, h: 700 });
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    o.observe(box.current!);
    return () => o.disconnect();
  }, []);
  const { width = WIDTH } = SCREENS.find((s) => s.id === screen)!;
  const scale = size.w / width;
  return (
    <section className="pane">
      <h2>{side === "en" ? "English" : inEnglish.of(lang)}</h2>
      <div className="screen" ref={box}>
        <iframe
          ref={frame}
          title={side === "en" ? "The app in English" : `The app in ${inEnglish.of(lang)}`}
          src={`app.html?lang=${lang}&screen=${screen}${screen.startsWith("tray") ? "&view=tray" : ""}`}
          onLoad={onLoad}
          style={{ width, height: size.h / scale, transform: `scale(${scale})` }}
        />
      </div>
    </section>
  );
}

/** The boxes for one string: one, or one for each plural form the language has. */
function Fields({ lang, k, value, onChange }: { lang: Lang; k: string; value: Entry; onChange: (e: Entry) => void }) {
  const src = en[k];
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
  const [screen, setScreen] = useState(() => SCREENS.find((s) => s.id === url.get("screen"))?.id ?? SCREENS[0].id);
  const [draft, setDraft] = useState<Draft>(() => loadDraft(lang));
  const [pick, setPick] = useState(true);
  const [key, setKey] = useState<string | null>(() => (url.get("key") && en[url.get("key")!] !== undefined ? url.get("key") : null));
  /** The strings where the last click landed: its text, then the tooltips of what it's in. */
  const [here, setHere] = useState<string[]>([]);
  const [seen, setSeen] = useState<string[]>([]);
  /** The list shows every string the app has, for those no screen here shows (errors, rare messages). */
  const [all, setAll] = useState(false);
  const [filter, setFilter] = useState("");
  const [words, setWords] = useState<FaithWord[]>([]);
  const [kept, setKept] = useState(true);
  const [note, setNote] = useState("");
  const enFrame = useRef<HTMLIFrameElement>(null);
  const toFrame = useRef<HTMLIFrameElement>(null);
  const dict = DICTS[lang]!;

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

  const choose = useCallback(
    (k: string | null, scroll: boolean) => {
      setKey(k);
      setNote("");
      both({ type: "select", key: k, scroll });
    },
    [both],
  );

  useEffect(() => {
    const hear = (e: MessageEvent<FromFrame>) => {
      if (e.origin !== location.origin) return;
      const from = e.source === enFrame.current?.contentWindow ? "en" : e.source === toFrame.current?.contentWindow ? "to" : null;
      if (!from) return;
      const m = e.data;
      if (m.type === "seen") {
        if (from === "to") setSeen(m.keys.filter((k) => en[k] !== undefined));
      } else if (m.type === "pick") {
        const ks = m.keys.filter((k) => en[k] !== undefined);
        setHere(ks);
        if (ks.length) choose(ks[0], false);
      } else send(from === "en" ? "to" : "en", { type: "deed", deed: m.deed });
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, [choose, send]);

  useEffect(() => both({ type: "mode", pick }), [both, pick]);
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

  const keep = (d: Draft) => {
    setDraft(d);
    setKept(saveDraft(lang, d));
  };
  const value = key === null ? "" : (draft.edits[key] ?? dict[key] ?? en[key]);
  const wrong = useMemo(() => (key === null ? [] : problems(en[key], value)), [key, value]);
  // Advice, not a mistake: someone who speaks the language may know better.
  const advice = useMemo(() => (key === null ? [] : faithProblems(words, key, value)), [key, value, words]);

  const change = (k: string, e: Entry) => {
    const edits = { ...draft.edits, [k]: e };
    const { [k]: _, ...ok } = draft.ok;
    keep({ edits, ok });
    send("to", { type: "entry", key: k, entry: e });
  };
  const undo = (k: string) => {
    const { [k]: _, ...edits } = draft.edits;
    const { [k]: __, ...ok } = draft.ok;
    keep({ edits, ok });
    send("to", { type: "entry", key: k, entry: dict[k] ?? en[k] });
  };

  const left = (d: Draft, k: string) => {
    const s = status(k, d, dict, en);
    return s === "todo" || s === "same" || (s === "changed" && problems(en[k], d.edits[k]).length > 0);
  };
  const show = (id: string) => {
    setScreen(id);
    setSeen([]);
    setHere([]);
    choose(null, false);
  };
  const after = SCREENS[(SCREENS.findIndex((x) => x.id === screen) + 1) % SCREENS.length];
  /** The next string on this screen nobody has looked at, after this one and then from the top. */
  const next = (d = draft) => {
    const at = key === null ? -1 : listed.indexOf(key);
    const k = [...listed.slice(at + 1), ...listed.slice(0, at + 1)].find((x) => x !== key && left(d, x));
    if (k !== undefined) {
      setHere([]);
      choose(k, true);
    } else setNote(all ? "Everything in this list is done." : "Everything on this screen is done.");
  };
  const right = () => {
    if (key === null || wrong.length) return;
    const d = { ...draft, ok: { ...draft.ok, [key]: value } };
    keep(d);
    next(d);
  };

  const done = KEYS.filter((k) => !left(draft, k)).length;
  const listed = useMemo(() => {
    if (!all) return seen;
    const f = filter.trim().toLowerCase();
    return f ? KEYS.filter((k) => `${text(en[k])} ${text(draft.edits[k] ?? dict[k])}`.toLowerCase().includes(f)) : KEYS;
  }, [all, filter, seen, draft, dict]);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    list.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [key, listed]);
  const doneHere = listed.filter((k) => !left(draft, k)).length;

  const download = () => {
    // Only what differs from the app's own, and nothing with a mistake the checks can see.
    const changed = Object.entries(draft.edits).filter(([k, e]) => en[k] !== undefined && JSON.stringify(e) !== JSON.stringify(dict[k]));
    const bad = changed.filter(([k, e]) => problems(en[k], e).length);
    if (bad.length) {
      choose(bad[0][0], true);
      setNote(`${bad.length === 1 ? "This translation needs" : `${bad.length} translations need`} fixing before the file can be made.`);
      return;
    }
    const file = {
      language: lang,
      translations: Object.fromEntries(changed),
      checked: Object.keys(draft.ok).filter((k) => en[k] !== undefined),
    };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2) + "\n"], { type: "application/json" }));
    a.download = `two-edged-sword-${lang}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <div
      className="page"
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          right();
        }
      }}
    >
      <header>
        <h1>Translate Two-edged Sword</h1>
        <label>
          Language{" "}
          <select
            value={lang}
            onChange={(e) => {
              const l = e.target.value as Lang;
              setLangId(l);
              setDraft(loadDraft(l));
              setSeen([]);
            }}
          >
            {TARGETS.map((l) => (
              <option key={l.id} value={l.id}>
                {inEnglish.of(l.id)} · {l.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Screen{" "}
          <select value={screen} onChange={(e) => show(e.target.value)}>
            {GROUPS.map((g) => (
              <optgroup key={g.name} label={g.name}>
                {g.screens.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="seg" role="group" aria-label="What a click does">
          <button aria-pressed={pick} onClick={() => setPick(true)}>
            Choose text
          </button>
          <button aria-pressed={!pick} onClick={() => setPick(false)}>
            Use the app
          </button>
        </div>
        <span className="grow" />
        <span className="progress">
          <progress max={KEYS.length} value={done} aria-label="Strings done" /> {done.toLocaleString("en")} of{" "}
          {KEYS.length.toLocaleString("en")} done
        </span>
        <button onClick={download} disabled={!Object.keys(draft.edits).length && !Object.keys(draft.ok).length}>
          Download my work
        </button>
      </header>
      {!kept && <p className="warn">This browser isn’t keeping your work. Download it before you close the page.</p>}

      <main>
        <Frame side="en" lang="en" screen={screen} frame={enFrame} onLoad={loaded("en")} />
        <Frame side="to" lang={lang} screen={screen} frame={toFrame} onLoad={loaded("to")} />
      </main>

      <footer>
        <nav aria-label="Strings">
          <h2>
            <span className="seg" role="group" aria-label="Which strings are listed">
              <button aria-pressed={!all} onClick={() => setAll(false)}>
                This screen
              </button>
              <button aria-pressed={all} onClick={() => setAll(true)}>
                All strings
              </button>
            </span>
            <span>{listed.length ? `${doneHere} of ${listed.length}` : ""}</span>
          </h2>
          {all && (
            <input
              type="search"
              placeholder="Find in English or the translation"
              aria-label="Find a string"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          )}
          <ul ref={list}>
            {listed.map((k) => (
              <li key={k}>
                <button
                  aria-current={k === key}
                  onClick={() => {
                    setHere([]);
                    choose(k, true);
                  }}
                >
                  <i className={status(k, draft, dict, en)} title={STATUS[status(k, draft, dict, en)]} />
                  {text(en[k])}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="edit">
          {key === null ? (
            <p className="hint">
              {note ||
                "Click any words in either picture to check or change their translation. For a button without words, this shows its tooltip."}
            </p>
          ) : (
            <>
              {here.length > 1 && (
                <div className="here">
                  {here.map((k) => (
                    <button key={k} aria-pressed={k === key} onClick={() => choose(k, false)}>
                      {text(en[k])}
                    </button>
                  ))}
                </div>
              )}
              <p className="source">
                {text(en[key])
                  .split(/(\{\w+\})/)
                  .map((s, i) => (i % 2 ? <code key={i}>{s}</code> : s))}
              </p>
              <Fields lang={lang} k={key} value={value} onChange={(e) => change(key, e)} />
              {[...wrong, ...advice].map((w) => (
                <p className="warn" key={w}>
                  {w}
                </p>
              ))}
              <div className="acts">
                <button className="primary" onClick={right} disabled={!!wrong.length} title="⌘↩ or Ctrl+Enter">
                  Looks right
                </button>
                <button onClick={() => next()}>Skip</button>
                {note && <button onClick={() => show(after.id)}>Next screen</button>}
                {draft.edits[key] !== undefined && <button onClick={() => undo(key)}>Undo my change</button>}
                <span className="hint">
                  {note || STATUS[status(key, draft, dict, en)] + (seen.length && !seen.includes(key) ? " · not on this screen" : "")}
                </span>
              </div>
            </>
          )}
          {key === null && (
            <div className="acts">
              <button className="primary" onClick={() => next()} disabled={!listed.length}>
                Start with the first unchecked
              </button>
              <button onClick={() => show(after.id)}>Next screen</button>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Editor />
  </StrictMode>,
);
