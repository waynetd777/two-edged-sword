// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { READ_START } from "../../src/reading";
import { ReactNode, useEffect, useRef, useState } from "react";
import { parseRef } from "../../src/bible";
import { Module, saved, scene } from "./api";
import { Help } from "./Help";
import { JournalList } from "./JournalEdit";
import { Icon } from "./icons";
import { NavButtons } from "./NavButtons";
import {
  applyBehind,
  behind,
  type BehindChoice,
  behindChoices,
  doneToday,
  firstUndone,
  fmtLong,
  markDayRead,
  partLabel,
  Part,
  partRef,
  partTicked,
  Plan,
  progressKey,
  psalmLabel,
  readOn,
  SequencePlan,
  shownPlan,
  streakWords,
  tickParts,
  today,
  todayFor,
  unmarkDayRead,
  WORDS,
  ymd,
} from "./plansShared";
import { useReadingDay } from "../../src/readingDay";
import { buildPlan, Choice, CHOICES, plansStore, startPlan, usePlans } from "./plansStore";
import type { Jump } from "./Search";
import { Settings } from "./Settings";
import { player, usePlayer } from "./player";
import { openIn, planBible, startQuiet } from "./QuietSession";
import { StepsList } from "./QuietSteps";

/** A screen with a title in its top bar: Journal, Settings and Help. */
export function Titled({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <header className="topbar">
        <NavButtons />
        <h1 className="bartitle">{title}</h1>
      </header>
      <div className="results">{children}</div>
    </>
  );
}

export const JournalScreen = () => (
  <Titled title="Journal">
    <JournalList />
  </Titled>
);
export const SettingsScreen = ({ modules }: { modules: Module[] }) => (
  <Titled title="Settings">
    <Settings modules={modules} />
  </Titled>
);
export const HelpScreen = () => (
  <Titled title="Help">
    <Help />
  </Titled>
);

/** Quiet time: today's reading from the current plan, Quiet time's steps, then the plans to keep or start. */
export function PlansTab({ modules, onLibrary }: { modules: Module[]; onJump: (j: Jump) => void; onLibrary: () => void }) {
  useEffect(() => {
    // Debug: plan=<choice> starts a plan.
    scene.then((sc) => {
      const c = sc.find((x) => x.startsWith("plan="))?.slice(5) as Choice | undefined;
      if (c && !plansStore.get().length) buildPlan(c, "kjv").then(startPlan);
    });
  }, []);
  // Drawn again when the reading day changes (at 4am), so a screen left open moves on to it.
  useReadingDay();
  // The current plan, or with none current the first, shown as paused (as on the computer).
  const plan = shownPlan(usePlans());
  const top = useRef<HTMLDivElement>(null);
  return (
    <>
      <header className="topbar">
        <NavButtons />
        <h1 className="bartitle">Quiet time</h1>
      </header>
      <div className="results" ref={top}>
        <p className="label" style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Today's reading</span>
          <span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>{fmtLong(today()).replace(/ \d{4}$/, "")}</span>
        </p>
        {plan ? (
          <TodayCard plan={plan} modules={modules} />
        ) : (
          <div className="card">
            <p style={{ margin: 0 }}>Choose a reading plan below, and today's reading shows here each day.</p>
          </div>
        )}
        {plan && <StepsList plan={plan} modules={modules} />}
        <div style={{ marginTop: 18 }}>
          <Plans modules={modules} onLibrary={onLibrary} onStarted={() => top.current?.scrollTo({ top: 0, behavior: "smooth" })} />
        </div>
      </div>
    </>
  );
}

function TodayCard({ plan, modules }: { plan: Plan; modules: Module[] }) {
  const pl = usePlayer();
  const d = today();
  const t = todayFor(plan);
  const key = progressKey(plan, d);
  const ticked = doneToday(plan, key);
  const read = readOn(plan, d);
  const seq = plan.kind === "sequence" ? plan : null;
  const finished = !!seq && t.label === "Finished";
  const late = seq ? behind(seq) : 0;
  const [behindOpen, setBehindOpen] = useState(false);
  const tick = (x: Part) => plansStore.update(tickParts(plan, key, [x], t.parts, d));
  /** Quiet time in the plan's steps, read aloud, each step going on to the next by itself. */
  const listen = () => startQuiet(plan, modules, true);
  const listening = pl.on;
  useEffect(() => {
    scene.then((sc) => sc.includes("listenplan") && setTimeout(listen, 1500));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // A Psalm-and-Proverb day that's read shows what was read, all ticked. A sequence plan has moved on
  // to its next day, unticked, which can be read ahead (as on the computer).
  const dayRead = plan.kind === "ppo" && read;

  return (
    <div className="card">
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8 }}>
        <span style={{ fontWeight: 600 }}>{plan.name}</span>
        <span className="m">{t.progress}</span>
      </div>
      <div className="progress" style={{ margin: "10px 0 4px" }}>
        <span style={{ width: `${t.pct}%` }} />
      </div>
      <p className="m" style={{ margin: "6px 0 0", lineHeight: 1.5 }}>
        {streakWords(plan).line}
      </p>
      {(!plan.active || (seq && !finished)) && (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 8 }}>
          {seq &&
            !finished &&
            (late > 0 ? (
              <button className="chip" onClick={() => setBehindOpen(true)}>
                {WORDS.behind(late)}
              </button>
            ) : (
              <span className="tag on" style={{ marginBottom: 0 }}>
                On track
              </span>
            ))}
          {!plan.active && (
            <>
              <span className="tag" style={{ marginBottom: 0 }}>
                {WORDS.paused}
              </span>
              <button className="chip on" onClick={() => plansStore.set((ps) => ps.map((x) => ({ ...x, active: x.id === plan.id })))}>
                {WORDS.resume}
              </button>
            </>
          )}
        </div>
      )}
      {finished ? (
        <p style={{ margin: "12px 0 0" }}>Finished. Well done! Choose a new plan under Quiet time.</p>
      ) : (
        <>
          {seq && (
            <p className="label" style={{ margin: "12px 0 0" }}>
              Next · day {firstUndone(seq) + 1}
            </p>
          )}
          <div style={{ marginTop: 8 }}>
            {t.parts.map((x, i) => {
              const on = dayRead || partTicked(x, ticked);
              return (
                <div key={i} className="row" style={{ padding: 0, borderTop: "1px solid var(--line)" }}>
                  <button
                    className={`tick ${on ? "on" : ""}`}
                    aria-label={on ? `${partLabel(x)} read` : `Mark ${partLabel(x)} read`}
                    onClick={() => !on && tick(x)}
                  >
                    {on && <Icon name="check" size={14} />}
                  </button>
                  <button
                    className="grow"
                    style={{
                      border: "none",
                      background: "none",
                      textAlign: "left",
                      minHeight: 48,
                      fontSize: 17,
                      fontFamily: "var(--read)",
                      color: on ? "var(--muted)" : "var(--text)",
                      textDecoration: on ? "line-through" : "none",
                    }}
                    onClick={() => openIn(planBible(plan, modules), partRef(x))}
                  >
                    {psalmLabel(partLabel(x))}
                  </button>
                  <span className="m">›</span>
                </div>
              );
            })}
          </div>
          {dayRead && (
            <p className="m" style={{ margin: "8px 0 0", display: "flex", alignItems: "center", gap: 6 }}>
              <Icon name="check" size={14} />
              Read today
            </p>
          )}
          <div className="actions">
            <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="primary" onClick={() => startQuiet(plan, modules, false)}>
                  {ticked.length && !dayRead ? WORDS.carryOn : WORDS.read}
                </button>
                <button className="secondary listenplan" onClick={() => (listening ? player.stop() : listen())}>
                  <Icon name="speaker" size={18} />
                  {listening ? "Stop" : WORDS.readAudio}
                </button>
              </div>
              {/* Once today is marked, a button undoes it. A sequence plan can still mark another day
                  read (reading ahead, or catching up), so it keeps both. */}
              {(read || !dayRead) && (
                <div style={{ display: "flex", gap: 8 }}>
                  {read && (
                    <button className="secondary" onClick={() => plansStore.update(unmarkDayRead(plan, d))}>
                      {WORDS.markUnread}
                    </button>
                  )}
                  {!dayRead && (
                    <button className="secondary" onClick={() => plansStore.update(markDayRead(plan, d))}>
                      {WORDS.markRead}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}
      {behindOpen && seq && (
        <BehindSheet
          plan={seq}
          onClose={() => setBehindOpen(false)}
          onApply={(p) => {
            plansStore.update(p);
            setBehindOpen(false);
          }}
        />
      )}
    </div>
  );
}

/** Behind on a plan: move the rest later, catch up, or skip the missed days: the computer's choices, in its words. */
function BehindSheet({ plan, onClose, onApply }: { plan: SequencePlan; onClose: () => void; onApply: (p: SequencePlan) => void }) {
  const [choice, setChoice] = useState<BehindChoice>("move");
  const { title, missed, choices } = behindChoices(plan);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <section className="sheet" aria-label="Behind on a reading plan" style={{ padding: "16px 16px calc(var(--bottom) + 16px)" }}>
        <p style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{title}</p>
        <p className="m" style={{ margin: "2px 0 12px" }}>
          {plan.name}
          {missed ? ` · ${missed}` : ""}
        </p>
        {choices.map((c) => (
          <button
            key={c.id}
            className={`card ${choice === c.id ? "current" : ""}`}
            aria-pressed={choice === c.id}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 2,
              width: "100%",
              textAlign: "left",
              marginBottom: 8,
              background: choice === c.id ? "var(--accentsoft)" : undefined,
            }}
            onClick={() => setChoice(c.id)}
          >
            <span style={{ fontWeight: 600 }}>{c.name}</span>
            <span className="m" style={{ lineHeight: 1.45 }}>
              {c.meta}
            </span>
          </button>
        ))}
        <div className="actions">
          <button className="secondary" onClick={onClose}>
            {WORDS.notNow}
          </button>
          <button className="primary" onClick={() => (choice === "catchup" ? onClose() : onApply(applyBehind(plan, choice)))}>
            {choices.find((c) => c.id === choice)!.name}
          </button>
        </div>
      </section>
    </>
  );
}

function Plans({ modules, onLibrary, onStarted }: { modules: Module[]; onLibrary: () => void; onStarted: () => void }) {
  const plans = usePlans();
  const [busy, setBusy] = useState<Choice | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Plan | null>(null);
  /** After the current plan is deleted, with others left: which to carry on with. */
  const [nextOpen, setNextOpen] = useState(false);
  const hasMeyer = modules.some((m) => m.kind === "commentary" && m.id === "meyer");
  const bible = saved("bible", READ_START.bible).replace(/\+$/, "");
  const bibleId = modules.some((m) => m.id === bible) ? bible : saved("bible", READ_START.bible);
  // How the next plan starts, as the desktop's "Choose a plan" asks: left alone, it starts today in
  // the Bible being read, at Psalm 1 and Genesis 1.
  const [options, setOptions] = useState(false);
  const [from, setFrom] = useState("");
  const [inBible, setInBible] = useState("");
  const [weekdays, setWeekdays] = useState(false);
  const [psalm, setPsalm] = useState(1);
  const [other, setOther] = useState("Genesis 1");
  const otherRef = parseRef(other);
  const otherOk = !!otherRef && otherRef.book !== 19 && otherRef.book !== 20;
  const bibles = modules.filter((m) => m.kind === "bible");

  const start = (c: Choice) => {
    setBusy(c);
    setErr(null);
    buildPlan(c, inBible || bibleId, {
      ...(from ? { start: from } : {}),
      weekdaysOnly: weekdays,
      psalm: Math.min(150, Math.max(1, psalm || 1)),
      ...(otherOk ? { other: [otherRef.book, otherRef.chapter] as [number, number] } : {}),
    })
      .then((p) => {
        // The current plan is always kept here, paused: it's deleted only by its own Delete, which asks.
        startPlan(p);
        onStarted();
      })
      .catch((e) => setErr(String(e)))
      .finally(() => setBusy(null));
  };

  return (
    <>
      {plans.length > 0 && (
        <>
          <p className="label">Your plans</p>
          {plans.map((p) => {
            const t = todayFor(p);
            return (
              <div key={p.id} className={`card ${p.active ? "current" : ""}`} style={{ marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ flex: 1, fontWeight: 600 }}>{p.name}</span>
                  {p.active ? <span className="tag on">Current</span> : <span className="tag">{WORDS.paused}</span>}
                </div>
                <p className="m" style={{ margin: "4px 0 8px" }}>
                  {t.progress} · {t.label}
                </p>
                <div className="progress">
                  <span style={{ width: `${t.pct}%` }} />
                </div>
                <div className="actions">
                  {p.active ? (
                    <button
                      className="secondary"
                      onClick={() => plansStore.set((ps) => ps.map((x) => (x.id === p.id ? { ...x, active: false } : x)))}
                    >
                      {WORDS.pause}
                    </button>
                  ) : (
                    <button className="secondary" onClick={() => plansStore.set((ps) => ps.map((x) => ({ ...x, active: x.id === p.id })))}>
                      {WORDS.resume}
                    </button>
                  )}
                  <button className="secondary danger" onClick={() => setDeleting(p)}>
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </>
      )}

      <p className="label" style={{ marginTop: plans.length ? 18 : 0 }}>
        Start a plan
      </p>
      <div className="card flush">
        {CHOICES.map((c) =>
          c.id === "meyer" && !hasMeyer ? (
            <button key={c.id} className="row" onClick={onLibrary}>
              <span className="grow" style={{ display: "flex", flexDirection: "column", padding: "8px 0" }}>
                <span>{c.name}</span>
                <span className="m">Download F. B. Meyer's notes in the Library first</span>
              </span>
              <span className="m">›</span>
            </button>
          ) : (
            <button key={c.id} className="row" disabled={!!busy} onClick={() => start(c.id)}>
              <span className="grow" style={{ display: "flex", flexDirection: "column", padding: "8px 0" }}>
                <span>{c.name}</span>
                <span className="m">{busy === c.id ? "Making the plan…" : c.meta}</span>
              </span>
              <span className="m">+</span>
            </button>
          ),
        )}
      </div>
      {err && (
        <p className="m" style={{ color: "var(--red)", marginTop: 8 }}>
          Couldn't make the plan: {err}
        </p>
      )}
      <p className="m" style={{ marginTop: 10, lineHeight: 1.5 }}>
        A plan starts today, in the Bible you're reading. Starting one pauses the current plan; it keeps its place.{" "}
        <button className="linkbtn" style={{ fontSize: 12, padding: 0 }} aria-expanded={options} onClick={() => setOptions(!options)}>
          {options ? "Hide options" : "Options…"}
        </button>
      </p>
      {options && (
        <div className="card flush">
          <label className="row">
            <span className="grow">Start date</span>
            <input type="date" className="time" value={from || ymd(today())} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="row">
            <span className="grow">Translation</span>
            <select className="time" value={inBible || bibleId} onChange={(e) => setInBible(e.target.value)}>
              {bibles.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.abbrev || m.title}
                </option>
              ))}
            </select>
          </label>
          <label className="row switch" style={{ justifyContent: "space-between" }}>
            <span className="grow">Weekdays only</span>
            <input type="checkbox" checked={weekdays} onChange={(e) => setWeekdays(e.target.checked)} />
            <span className="knob" aria-hidden="true" />
          </label>
          <label className="row">
            <span className="grow">First psalm</span>
            <input
              type="number"
              className="time"
              style={{ width: 84 }}
              min={1}
              max={150}
              inputMode="numeric"
              value={psalm || ""}
              onChange={(e) => setPsalm(+e.target.value)}
            />
          </label>
          <label className="row">
            <span className="grow">First other chapter</span>
            <input
              className="time"
              style={{ width: 150, borderColor: otherOk ? undefined : "var(--red)" }}
              aria-label="First other chapter"
              aria-invalid={!otherOk}
              autoCapitalize="words"
              autoCorrect="off"
              value={other}
              onChange={(e) => setOther(e.target.value)}
            />
          </label>
          <p className="m" style={{ margin: 0, padding: "0 14px 12px", lineHeight: 1.5 }}>
            Weekdays only is for plans with an end. The first psalm and other chapter are for Psalm, Proverb and one more.
          </p>
        </div>
      )}

      {deleting && (
        <>
          <div className="scrim" onClick={() => setDeleting(null)} />
          <section className="sheet" aria-label="Delete plan" style={{ padding: "16px 16px calc(var(--bottom) + 16px)" }}>
            <p style={{ margin: "0 0 14px", fontSize: 16 }}>Delete “{deleting.name}” and its progress?</p>
            <div className="actions">
              <button className="secondary" onClick={() => setDeleting(null)}>
                Keep
              </button>
              <button
                className="primary danger"
                onClick={() => {
                  plansStore.set((ps) => ps.filter((x) => x.id !== deleting.id));
                  if (deleting.active && plans.length > 1) setNextOpen(true);
                  setDeleting(null);
                }}
              >
                Delete
              </button>
            </div>
          </section>
        </>
      )}

      {nextOpen && (
        <>
          <div className="scrim" onClick={() => setNextOpen(false)} />
          <section className="sheet" aria-label="Choose your current plan" style={{ padding: "16px 16px calc(var(--bottom) + 16px)" }}>
            <p style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{WORDS.nextPlan}</p>
            <p className="m" style={{ margin: "2px 0 12px" }}>
              {WORDS.nextPlanNote}
            </p>
            <div className="card flush" style={{ marginBottom: 12 }}>
              {plans.map((p) => (
                <button
                  key={p.id}
                  className="row"
                  onClick={() => {
                    plansStore.set((ps) => ps.map((x) => ({ ...x, active: x.id === p.id })));
                    setNextOpen(false);
                  }}
                >
                  <Icon name="play" size={16} />
                  <span className="grow">{p.name}</span>
                </button>
              ))}
            </div>
            <div className="actions">
              <button className="secondary" onClick={() => setNextOpen(false)}>
                {WORDS.notNow}
              </button>
            </div>
          </section>
        </>
      )}
    </>
  );
}
