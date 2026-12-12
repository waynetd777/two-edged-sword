// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { book, BOOKS, fmtRef, parseRef, psalmLabel, SECTIONS, SHORT } from "./bible";
import { Icon, Play } from "./icons";
import { intlLocale, pn, t } from "./i18n";
import {
  buildPlan,
  PLAN_CHOICES,
  type PlanChoice,
  withPlanStarted,
  addDays,
  balanced,
  behind,
  chaptersOf,
  dateOf,
  dayLabel,
  dueBefore,
  firstUndone,
  fmtDay,
  fmtLong,
  indexOn,
  markDayRead,
  markPpoRead,
  paired,
  readOn,
  streak,
  unmarkDayRead,
  parseYmd,
  partRef,
  perDay,
  Plan,
  PpoPlan,
  doneToday,
  progressKey,
  ppoHistory,
  ppoPreview,
  ppoUpcoming,
  SequencePlan,
  Sizes,
  today,
  todayFor,
  todayIfOngoing,
  ymd,
} from "./plans";
import { BibleSelect, SearchField, Topbar } from "./Shell";
import { uid, useApp } from "./state";
import { useReadingDay } from "./readingDay";
import { confirmDelete, Dialog, Seg } from "./ui";
import { useStartQuietTime } from "./QuietTime";
import { StepsCard } from "./QuietSteps";
import { useAssistant } from "./assistant";
import { chapterSizes } from "./sizes";
import { bookName, fmtRefUI, sectionName } from "./booknames";

/** A plan is read in the Bible it was set up with, when that Bible is still in the library. */
function readInPlanBible(app: ReturnType<typeof useApp>, plan: Plan) {
  if (app.mod("bible", plan.bible) && app.settings.bible !== plan.bible) app.set({ bible: plan.bible });
}

export function PlansScreen({ openPalette }: { openPalette: () => void }) {
  const app = useApp();
  const plan = app.plans.find((p) => p.active) ?? app.plans[0];
  const [picker, setPicker] = useState(false);
  const [builder, setBuilder] = useState(false);
  const [behindOpen, setBehindOpen] = useState(false);
  /** After the current plan is deleted, with others left: which to carry on with. */
  const [nextOpen, setNextOpen] = useState(false);

  // Drawn again when the reading day changes (at 4am), so a screen left open moves on to it.
  useReadingDay();
  const update = (p: Plan) => app.setPlans((ps) => ps.map((x) => (x.id === p.id ? p : x)));
  const tdy = plan ? todayFor(plan) : null;
  const late = plan?.kind === "sequence" ? behind(plan) : 0;

  // Offer to catch up when behind, as Settings says.
  useEffect(() => {
    if (plan?.kind !== "sequence" || late <= 0 || !plan.active) return;
    const w = app.settings.whenBehind;
    if (w === "ask") return;
    if (w === "move") update({ ...plan, shift: plan.shift + late });
    if (w === "skip")
      update({
        ...plan,
        skipped: [
          ...plan.skipped,
          ...plan.days.map((_, i) => i).filter((i) => i < dueBefore(plan, today()) && !plan.done.includes(i) && !plan.skipped.includes(i)),
        ],
      });
  }, [plan?.id, late]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!plan) {
    return (
      <div className="main">
        <Topbar>
          <SearchField onOpen={openPalette} />
        </Topbar>
        <div style={{ flexGrow: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div className="card" style={{ padding: 28, maxWidth: 480, display: "flex", flexDirection: "column", gap: 10 }}>
            <h1 style={{ margin: 0, font: "500 28px var(--display)" }}>{t("Quiet time")}</h1>
            <p style={{ margin: 0, color: "var(--muted)" }}>
              {t("Read through the Bible, a part of it, or a Psalm, a Proverb and one more chapter every day.")}
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn primary" type="button" onClick={() => setPicker(true)}>
                {t("Choose a plan…")}
              </button>
              <button className="btn" type="button" onClick={() => setBuilder(true)}>
                {t("Make a plan…")}
              </button>
            </div>
          </div>
        </div>
        {picker && (
          <PlanPicker
            onClose={() => setPicker(false)}
            onBuild={() => {
              setPicker(false);
              setBuilder(true);
            }}
          />
        )}
        {builder && <PlanBuilder onClose={() => setBuilder(false)} />}
      </div>
    );
  }

  const seq = plan.kind === "sequence" ? plan : null;
  const finish = seq ? dateOf(seq, seq.days.length - 1) : null;

  return (
    <div className="main">
      <Topbar>
        <SearchField onOpen={openPalette} />
      </Topbar>
      <div className="scroll" style={{ flexGrow: 1, padding: "20px 28px 100px", display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
          <h1 style={{ margin: 0, font: "500 30px/1 var(--display)" }}>{t("Quiet time")}</h1>
          {app.plans.length > 1 && (
            <select
              className="btn small"
              value={plan.id}
              onChange={(e) => app.setPlans((ps) => ps.map((p) => ({ ...p, active: p.id === e.target.value })))}
              aria-label={t("Plan")}
            >
              {app.plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          <div style={{ marginInlineStart: "auto", alignSelf: "center", display: "flex", alignItems: "center", gap: 14 }}>
            <button className="btn" type="button" onClick={() => setPicker(true)}>
              <Icon name="plus" />
              {t("Choose a plan…")}
            </button>
            <button className="btn" type="button" onClick={() => setBuilder(true)}>
              {t("Make a plan…")}
            </button>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 440px", gap: 16 }}>
          <div className="card" style={{ padding: "22px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="label">{t("Current plan")}</span>
              {seq &&
                (late > 0 ? (
                  <button
                    type="button"
                    className="chip"
                    style={{ color: "var(--pufg)", borderColor: "var(--pufg)" }}
                    onClick={() => setBehindOpen(true)}
                  >
                    {pn(late, "{n} behind", "{n} behind")} {t("· catch up…")}
                  </button>
                ) : (
                  <span className="chip" style={{ color: "var(--good)", borderColor: "var(--good)", cursor: "default" }}>
                    {t("On track")}
                  </span>
                ))}
              {!plan.active && (
                <>
                  <span
                    className="chip"
                    style={{ color: "var(--pufg)", borderColor: "var(--pufg)", background: "var(--pubg)", cursor: "default" }}
                  >
                    {t("Paused")}
                  </span>
                  <button className="btn primary small" type="button" onClick={() => update({ ...plan, active: true })}>
                    <Play size={11} />
                    {t("Resume plan")}
                  </button>
                </>
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ font: "500 34px/1.1 var(--display)" }}>{plan.name}</div>
              <div style={{ color: "var(--muted)" }}>
                {finish
                  ? t("Started {start} · finishes {end}", { start: fmtLong(parseYmd(plan.start)), end: fmtLong(finish) })
                  : t("Started {start} · no end: it goes round again", { start: fmtLong(parseYmd(plan.start)) })}{" "}
                · {app.mod("bible", plan.bible)?.abbrev ?? plan.bible}
              </div>
            </div>
            {seq ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontVariantNumeric: "tabular-nums" }}>
                  <span>
                    <b>{seq.done.length}</b> {pn(seq.days.length, "of {n} day", "of {n} days")}
                  </span>
                  <span style={{ color: "var(--muted)" }}>
                    {tdy?.pct}% · {pn(seq.days.length - seq.done.length - seq.skipped.length, "{n} to go", "{n} to go")}
                  </span>
                </div>
                <div style={{ height: 8, borderRadius: 999, background: "var(--border)", overflow: "hidden" }}>
                  <div style={{ width: `${tdy?.pct}%`, height: 8, background: "var(--accent)" }} />
                </div>
                <StreakLine plan={plan} />
              </div>
            ) : (
              plan.kind === "ppo" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>
                      <b>{plan.doneDates.length}</b> {pn(plan.doneDates.length, "day read", "days read")}
                    </span>
                    <span style={{ color: "var(--muted)" }}>
                      {t("next other chapter {book} {chapter} · {pct}% round", {
                        book: bookName(plan.nextOther[0]),
                        chapter: plan.nextOther[1],
                        pct: tdy!.pct,
                      })}
                    </span>
                  </div>
                  <div style={{ height: 8, borderRadius: 999, background: "var(--border)", overflow: "hidden" }}>
                    <div style={{ width: `${tdy?.pct}%`, height: 8, background: "var(--accent)" }} />
                  </div>
                  <StreakLine plan={plan} />
                </div>
              )
            )}
            <div style={{ display: "flex", gap: 8, marginTop: "auto", flexWrap: "wrap" }}>
              {plan.active && (
                <button className="btn" type="button" onClick={() => update({ ...plan, active: false })}>
                  {t("Pause plan")}
                </button>
              )}
              {seq && (
                <button className="btn" type="button" onClick={() => setBehindOpen(true)}>
                  {t("Move the rest later…")}
                </button>
              )}
              <button
                className="btn"
                type="button"
                style={{ marginInlineStart: "auto", color: "var(--bad)" }}
                onClick={async () => {
                  if (
                    !(await confirmDelete(
                      t("the plan “{name}”", { name: plan.name }),
                      t("Its progress is lost too. This can't be undone."),
                    ))
                  )
                    return;
                  app.setPlans((ps) => ps.filter((p) => p.id !== plan.id));
                  if (plan.active && app.plans.length > 1) setNextOpen(true);
                }}
              >
                <Icon name="trash" />
                {t("Delete")}
              </button>
            </div>
          </div>
          <TodayCard plan={plan} update={update} />
        </div>
        <StepsCard plan={plan} update={update} />
        <TryQuietTime plan={plan} />
        <div style={{ display: "grid", gridTemplateColumns: "420px minmax(0,1fr)", gap: 16 }}>
          <PlanCalendar plan={plan} />
          <ComingUp plan={plan} />
        </div>
      </div>
      {picker && (
        <PlanPicker
          onClose={() => setPicker(false)}
          onBuild={() => {
            setPicker(false);
            setBuilder(true);
          }}
        />
      )}
      {builder && <PlanBuilder onClose={() => setBuilder(false)} />}
      {nextOpen && (
        <NextPlanDialog
          onClose={() => setNextOpen(false)}
          onChoose={(id) => {
            app.setPlans((ps) => ps.map((p) => ({ ...p, active: p.id === id })));
            setNextOpen(false);
          }}
        />
      )}
      {behindOpen && seq && (
        <BehindDialog
          plan={seq}
          onClose={() => setBehindOpen(false)}
          onApply={(p) => {
            update(p);
            setBehindOpen(false);
          }}
        />
      )}
    </div>
  );
}

type Choice = PlanChoice;

function PlanPicker({ onClose, onBuild }: { onClose: () => void; onBuild: () => void }) {
  const app = useApp();
  const meyer = app.mod("commentary", "meyer");
  const [choice, setChoice] = useState<Choice>("ppo");
  const [start, setStart] = useState(ymd(today()));
  const [bible, setBible] = useState(app.settings.bible);
  const [weekdays, setWeekdays] = useState(false);
  const [keep, setKeep] = useState(true);
  const [psalm, setPsalm] = useState(1);
  const [other, setOther] = useState("Genesis 1");
  const [otherFrom, setOtherFrom] = useState<PpoPlan["otherFrom"]>("all");
  const [shortMonths, setShortMonths] = useState<PpoPlan["shortMonths"]>("last");
  const [preview, setPreview] = useState<{ date: string; label: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const otherRef = parseRef(other);
  const otherOk = !!otherRef && otherRef.book !== 19 && otherRef.book !== 20;

  // The plans offered, as the phone offers them (plans.ts); Meyer's once his notes are in the library.
  // The shared list's English strings are the keys; t() renders them in the chosen language.
  const OPTIONS = PLAN_CHOICES.filter((o) => o.id !== "meyer" || meyer).map((o) => ({
    ...o,
    name: t(o.name),
    meta: t(o.meta),
    group: t(o.group),
  }));

  const build = (): Promise<Plan> =>
    buildPlan(
      choice,
      {
        bible,
        start,
        weekdaysOnly: weekdays,
        psalm,
        other: otherRef ? [otherRef.book, otherRef.chapter] : undefined,
        otherFrom,
        shortMonths,
      },
      { sizes: chapterSizes, meyer: () => api.commentaryRanges("meyer") },
    );

  useEffect(() => {
    let dead = false;
    if (choice === "ppo" && !otherOk) {
      setPreview([]);
      return;
    }
    build()
      .then((p) => {
        if (dead) return;
        if (p.kind === "ppo")
          setPreview(
            ppoPreview(p, parseYmd(start), 8).map((x) => ({
              date: fmtDay(x.date),
              label: x.parts.map((q) => psalmLabel(fmtRefUI(partRef(q)))).join(" · "),
            })),
          );
        else setPreview(p.days.slice(0, 7).map((d, i) => ({ date: fmtDay(dateOf(p, i)), label: dayLabel(d) })));
      })
      .catch((e) => {
        if (!dead) {
          console.error(e);
          setPreview([]);
        }
      });
    return () => {
      dead = true;
    };
  }, [choice, start, bible, weekdays, psalm, other, otherFrom, shortMonths]); // eslint-disable-line react-hooks/exhaustive-deps

  const startPlan = async () => {
    setBusy(true);
    let p: Plan;
    try {
      p = await build();
    } catch (e) {
      app.toast(t("Couldn't make the plan: {reason}", { reason: String(e) }));
      return;
    } finally {
      setBusy(false);
    }
    // The new plan becomes the current one; the old one is kept (paused) or removed.
    app.setPlans((ps) => withPlanStarted(ps, p, keep));
    onClose();
  };
  const opt = OPTIONS.find((o) => o.id === choice)!;
  let lastGroup = "";
  return (
    <Dialog onClose={onClose} width={900} label={t("Choose a reading plan")}>
      <div style={{ display: "grid", gridTemplateColumns: "330px minmax(0,1fr)", minHeight: 520 }}>
        <div style={{ borderInlineEnd: "1px solid var(--border)", padding: "16px 10px", display: "flex", flexDirection: "column", gap: 2 }}>
          <div style={{ font: "500 24px/1.2 var(--display)", padding: "0 12px 6px" }}>{t("Choose a plan")}</div>
          {OPTIONS.map((o) => {
            const head =
              o.group !== lastGroup ? (
                <div className="label" style={{ padding: "10px 12px 4px" }}>
                  {o.group}
                </div>
              ) : null;
            lastGroup = o.group;
            return (
              <div key={o.id}>
                {head}
                <ChoiceCard on={choice === o.id} title={o.name} meta={o.meta} onClick={() => setChoice(o.id)} />
              </div>
            );
          })}
          <div className="label" style={{ padding: "10px 12px 4px" }}>
            {t("Your own")}
          </div>
          <button type="button" className="bm" style={{ padding: "10px 12px" }} onClick={onBuild}>
            <b>{t("Make a plan…")}</b>
            <span className="r">{t("choose books and pace")}</span>
          </button>
        </div>
        <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ font: "500 26px/1.15 var(--display)" }}>{opt.name}</div>
          {choice === "ppo" && (
            <div style={{ color: "var(--muted)" }}>
              {t(
                "Three chapters a day. Proverbs follows the date. Psalms and the other chapter carry on in order and start again at the beginning when they run out.",
              )}
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "120px minmax(0,1fr)", gap: "8px 10px", alignItems: "center" }}>
            <span className="n">{t("Start")}</span>
            <input type="date" className="btn" value={start} onChange={(e) => setStart(e.target.value)} style={{ width: 200 }} />
            {choice === "ppo" && (
              <>
                <span className="n">{t("First psalm")}</span>
                <select className="btn" value={psalm} onChange={(e) => setPsalm(+e.target.value)} style={{ width: 200 }}>
                  {Array.from({ length: 150 }, (_, i) => (
                    <option key={i} value={i + 1}>
                      {t("Psalm {n}", { n: i + 1 })}
                    </option>
                  ))}
                </select>
                <span className="n">{t("First chapter")}</span>
                <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <label className="field" style={{ width: 200 }}>
                    <input value={other} onChange={(e) => setOther(e.target.value)} aria-label={t("First chapter")} />
                  </label>
                  <span className={otherOk ? "n" : "err"} style={{ fontSize: 12 }}>
                    {otherOk
                      ? t("then {book} {n}", {
                          book: bookName(otherRef!.book),
                          n: otherRef!.chapter + 1 <= book(otherRef!.book).chapters ? otherRef!.chapter + 1 : "…",
                        })
                      : t("e.g. John 3 (not Psalms or Proverbs)")}
                  </span>
                </span>
                <span className="n">{t("Taken from")}</span>
                <Seg
                  value={otherFrom}
                  options={[
                    ["all", t("Whole Bible")],
                    ["ot", t("Old Testament")],
                    ["nt", t("New Testament")],
                  ]}
                  onChange={setOtherFrom}
                />
                <span className="n">{t("Short months")}</span>
                <Seg
                  value={shortMonths}
                  options={[
                    ["last", t("Read leftover Proverbs on the last day")],
                    ["skip", t("Skip them")],
                  ]}
                  onChange={setShortMonths}
                />
              </>
            )}
            <span className="n">{t("Translation")}</span>
            <BibleSelect titled all value={bible} onChange={setBible} style={{ width: 260 }} />
            {choice !== "ppo" && (
              <>
                <span className="n">{t("Days")}</span>
                <label className="opt">
                  <input type="checkbox" checked={weekdays} onChange={(e) => setWeekdays(e.target.checked)} />
                  {t("Weekdays only")}
                </label>
              </>
            )}
          </div>
          <div style={{ padding: "10px 14px", borderRadius: 10, background: "var(--panel2)", border: "1px solid var(--border)" }}>
            <div className="label" style={{ paddingBottom: 4 }}>
              {t("First week")}
            </div>
            {preview.map((x) => (
              <div
                key={x.date}
                style={{
                  display: "grid",
                  gridTemplateColumns: "100px minmax(0,1fr)",
                  gap: 8,
                  fontSize: 12.5,
                  minHeight: 24,
                  alignItems: "center",
                  borderBottom: "1px solid var(--border)",
                }}
              >
                <span style={{ color: "var(--muted)" }}>{x.date}</span>
                <span>{x.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="foot">
        {app.plans.some((p) => p.active) && (
          <label className="opt">
            <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
            {t("Keep my current plan too")}
          </label>
        )}
        <button className="btn" type="button" style={{ marginInlineStart: "auto" }} onClick={onClose}>
          {t("Cancel")}
        </button>
        <button className="btn primary" type="button" disabled={busy || (choice === "ppo" && !otherOk)} onClick={startPlan}>
          {t("Start plan")}
        </button>
      </div>
    </Dialog>
  );
}

function PlanBuilder({ onClose }: { onClose: () => void }) {
  const app = useApp();
  const [name, setName] = useState("");
  const [books, setBooks] = useState<number[]>([1, 2, 3, 4, 5]);
  const [pace, setPace] = useState<"chapters" | "finish" | "even">("chapters");
  const [n, setN] = useState(2);
  const [finishBy, setFinishBy] = useState(ymd(addDays(today(), 90)));
  const [order, setOrder] = useState<"bible" | "paired">("bible");
  const [weekdays, setWeekdays] = useState(false);
  const [start, setStart] = useState(ymd(today()));
  const [s, setS] = useState<Sizes>([]);
  useEffect(() => {
    let live = true;
    chapterSizes(app.settings.bible)
      .then((x) => live && setS(x))
      .catch((e) => app.toast(t("Couldn't read the Bible's chapters: {reason}", { reason: String(e) })));
    return () => {
      live = false;
    };
  }, [app.settings.bible]); // eslint-disable-line react-hooks/exhaustive-deps
  const chs = chaptersOf(s, books);
  const verses = chs.reduce((a, c) => a + c[2], 0);
  const daysUntil = Math.max(1, Math.round((parseYmd(finishBy).getTime() - parseYmd(start).getTime()) / 86400000) + 1);
  const days = !chs.length
    ? []
    : order === "paired"
      ? paired(chs)
      : pace === "chapters"
        ? perDay(chs, n)
        : pace === "finish"
          ? balanced(chs, Math.min(daysUntil, chs.length))
          : balanced(chs, Math.max(1, Math.round(verses / 85)));
  const toggle = (b: number) => setBooks((x) => (x.includes(b) ? x.filter((y) => y !== b) : [...x, b].sort((a, c) => a - c)));
  const group = (from: number, to: number) => {
    const g = BOOKS.filter((b) => b.n >= from && b.n <= to).map((b) => b.n);
    setBooks((x) =>
      g.every((y) => x.includes(y)) ? x.filter((y) => !g.includes(y)) : Array.from(new Set([...x, ...g])).sort((a, c) => a - c),
    );
  };
  const label = books.length
    ? books.length === 1
      ? bookName(books[0])
      : t("{from} to {to}", { from: bookName(books[0]), to: bookName(books[books.length - 1]) })
    : "";
  const plan: SequencePlan = {
    id: uid(),
    kind: "sequence",
    name: name.trim() || label,
    start,
    bible: app.settings.bible,
    weekdaysOnly: weekdays,
    days,
    done: [],
    skipped: [],
    shift: 0,
    active: true,
  };
  const end = days.length ? dateOf(plan, days.length - 1) : null;
  return (
    <Dialog onClose={onClose} width={780} label={t("Make a plan")}>
      <div style={{ padding: "20px 24px 6px" }}>
        <div style={{ font: "500 26px/1.15 var(--display)" }}>{t("Make a plan")}</div>
        <div style={{ color: "var(--muted)" }}>{t("Choose what to read and how fast. The app splits it into days.")}</div>
      </div>
      <div style={{ padding: "10px 24px", display: "flex", flexDirection: "column", gap: 14, overflowY: "auto" }}>
        <div style={{ display: "grid", gridTemplateColumns: "90px minmax(0,1fr)", gap: 10, alignItems: "center" }}>
          <span className="n">{t("Name")}</span>
          <label className="field" style={{ width: 320 }}>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={label || t("My plan")} aria-label={t("Plan name")} />
          </label>
          <span className="n">{t("Start")}</span>
          <input type="date" className="btn" value={start} onChange={(e) => setStart(e.target.value)} style={{ width: 200 }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <span className="label" style={{ marginInlineEnd: 8 }}>
              {t("Books")}
            </span>
            {SECTIONS.map((x) => (
              <button key={x.name} type="button" className="chip" onClick={() => group(x.from, x.to)}>
                {sectionName(x.name)}
              </button>
            ))}
            <button type="button" className="chip" onClick={() => setBooks([])}>
              {t("Clear")}
            </button>
          </div>
          {[BOOKS.filter((b) => b.n <= 39), BOOKS.filter((b) => b.n >= 40)].map((list, k) => (
            <div key={k} style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
              {list.map((b) => (
                <button
                  key={b.n}
                  type="button"
                  title={b.name}
                  aria-pressed={books.includes(b.n)}
                  onClick={() => toggle(b.n)}
                  style={{
                    height: 24,
                    padding: "0 6px",
                    borderRadius: 6,
                    border: "1px solid var(--border)",
                    background: books.includes(b.n) ? "var(--accent)" : "var(--panel)",
                    color: books.includes(b.n) ? "var(--onaccent)" : "var(--muted)",
                    fontSize: 11.5,
                    fontWeight: books.includes(b.n) ? 600 : 400,
                    cursor: "pointer",
                  }}
                >
                  {SHORT[b.n - 1]}
                </button>
              ))}
            </div>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span className="label">{t("Pace")}</span>
            <label className="opt">
              <input type="radio" name="pace" checked={pace === "chapters"} onChange={() => setPace("chapters")} />
              <select
                className="btn small"
                value={n}
                onChange={(e) => {
                  setN(+e.target.value);
                  setPace("chapters");
                }}
              >
                {[1, 2, 3, 4, 5, 6].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              {t("chapters a day")}
            </label>
            <label className="opt">
              <input type="radio" name="pace" checked={pace === "finish"} onChange={() => setPace("finish")} />
              {t("Finish by")}{" "}
              <input
                type="date"
                className="btn small"
                value={finishBy}
                onChange={(e) => {
                  setFinishBy(e.target.value);
                  setPace("finish");
                }}
              />
            </label>
            <label className="opt">
              <input type="radio" name="pace" checked={pace === "even"} onChange={() => setPace("even")} />
              {t("Even days of about 85 verses")}
            </label>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span className="label">{t("Order")}</span>
            <label className="opt">
              <input type="radio" name="ord" checked={order === "bible"} onChange={() => setOrder("bible")} />
              {t("In Bible order")}
            </label>
            <label className="opt">
              <input type="radio" name="ord" checked={order === "paired"} onChange={() => setOrder("paired")} />
              {t("One Old and one New Testament chapter a day")}
            </label>
            <label className="opt">
              <input type="checkbox" checked={weekdays} onChange={(e) => setWeekdays(e.target.checked)} />
              {t("Weekdays only")}
            </label>
          </div>
        </div>
        {days.length > 0 && (
          <div
            style={{
              padding: "12px 14px",
              borderRadius: 10,
              background: "var(--accentsoft)",
              border: "1px solid var(--ring)",
              display: "flex",
              alignItems: "center",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <b>
                {label} · {pn(chs.length, "{n} chapter", "{n} chapters")}
              </b>
              <span className="hint">
                {pn(days.length, "{n} day", "{n} days")} ·{" "}
                {t("{start} to {end}", { start: fmtLong(parseYmd(start)), end: end ? fmtLong(end) : "" })}
              </span>
            </div>
            <span className="n" style={{ marginInlineStart: "auto" }}>
              {t("Day 1: {reading}", { reading: dayLabel(days[0]) })}
            </span>
          </div>
        )}
      </div>
      <div className="foot">
        <span className="hint">{t("You can pause or move a plan later without losing progress.")}</span>
        <button className="btn" type="button" style={{ marginInlineStart: "auto" }} onClick={onClose}>
          {t("Cancel")}
        </button>
        <button
          className="btn primary"
          type="button"
          disabled={!days.length}
          onClick={() => {
            app.setPlans((ps) => withPlanStarted(ps, plan));
            onClose();
          }}
        >
          {t("Create plan")}
        </button>
      </div>
    </Dialog>
  );
}

function BehindDialog({ plan, onClose, onApply }: { plan: SequencePlan; onClose: () => void; onApply: (p: SequencePlan) => void }) {
  const app = useApp();
  const late = behind(plan);
  const [choice, setChoice] = useState<"move" | "catchup" | "skip">("move");
  const [always, setAlways] = useState(false);
  const due = dueBefore(plan, today());
  const missed = plan.days.map((_, i) => i).filter((i) => i < due && !plan.done.includes(i) && !plan.skipped.includes(i));
  const oldEnd = dateOf(plan, plan.days.length - 1);
  const newEnd = dateOf({ ...plan, shift: plan.shift + late }, plan.days.length - 1);
  const apply = () => {
    if (always && choice !== "catchup") app.set({ whenBehind: choice });
    if (choice === "move") onApply({ ...plan, shift: plan.shift + late });
    else if (choice === "skip") onApply({ ...plan, skipped: [...plan.skipped, ...missed] });
    else onClose();
  };
  const opts: [typeof choice, string, string][] = [
    [
      "move",
      t("Move the rest later"),
      late
        ? t("Carry on from {reading} today. The plan now finishes {now} instead of {before}.", {
            reading: dayLabel(plan.days[missed[0]]),
            now: fmtLong(newEnd),
            before: fmtLong(oldEnd),
          })
        : t("You're up to date. Nothing to move."),
    ],
    ["catchup", t("Catch up"), t("Keep the dates and read the missed days alongside today's. Tick them off as you go.")],
    [
      "skip",
      t("Skip them"),
      pn(
        missed.length,
        "Mark {n} missed reading as skipped. They stay in the calendar so you can read them any time.",
        "Mark {n} missed readings as skipped. They stay in the calendar so you can read them any time.",
      ),
    ],
  ];
  return (
    <Dialog onClose={onClose} width={600} label={t("Behind on a reading plan")}>
      <div style={{ padding: "20px 24px 8px" }}>
        <div style={{ font: "500 26px/1.15 var(--display)" }}>
          {late ? pn(late, "You're {n} reading behind", "You're {n} readings behind") : t("You're up to date")}
        </div>
        <div style={{ color: "var(--muted)" }}>
          {plan.name}
          {missed.length
            ? t("· missed {readings}", {
                readings: `${missed
                  .slice(0, 4)
                  .map((i) => dayLabel(plan.days[i]))
                  .join(", ")}${missed.length > 4 ? "…" : ""}`,
              })
            : ""}
        </div>
      </div>
      <div style={{ padding: "8px 18px", display: "flex", flexDirection: "column", gap: 6 }}>
        {opts.map(([id, title, m]) => (
          <ChoiceCard key={id} on={choice === id} title={title} meta={m} onClick={() => setChoice(id)} />
        ))}
      </div>
      <div
        className="hint"
        style={{
          margin: "4px 24px 14px",
          padding: "10px 12px",
          borderRadius: 9,
          background: "var(--panel2)",
          border: "1px solid var(--border)",
        }}
      >
        {t(
          "In the Psalm, Proverb and one more plan, Proverbs always follows the date and the Psalm and other chapter simply wait for you, so it never falls behind.",
        )}
      </div>
      <div className="foot">
        <label className="opt">
          <input type="checkbox" checked={always} onChange={(e) => setAlways(e.target.checked)} disabled={choice === "catchup"} />
          {t("Always do this")}
        </label>
        <button className="btn" type="button" style={{ marginInlineStart: "auto" }} onClick={onClose}>
          {t("Not now")}
        </button>
        <button className="btn primary" type="button" onClick={apply}>
          {opts.find((o) => o[0] === choice)![1]}
        </button>
      </div>
    </Dialog>
  );
}

/** After the current plan is deleted: one of the others to make current, or none for now. */
function NextPlanDialog({ onClose, onChoose }: { onClose: () => void; onChoose: (id: string) => void }) {
  const app = useApp();
  return (
    <Dialog onClose={onClose} width={480} label={t("Choose your current plan")}>
      <div style={{ padding: "20px 24px 8px" }}>
        <div style={{ font: "500 26px/1.15 var(--display)" }}>{t("Carry on with another plan?")}</div>
        <div style={{ color: "var(--muted)" }}>{t("Choose one to make it your current plan. The others stay paused.")}</div>
      </div>
      <div style={{ padding: "6px 24px 14px", display: "flex", flexDirection: "column", gap: 6 }}>
        {app.plans.map((p) => (
          <button key={p.id} className="btn" type="button" style={{ justifyContent: "flex-start" }} onClick={() => onChoose(p.id)}>
            <Play size={11} />
            {p.name}
          </button>
        ))}
      </div>
      <div className="foot">
        <button className="btn" type="button" style={{ marginInlineStart: "auto" }} onClick={onClose}>
          {t("Not now")}
        </button>
      </div>
    </Dialog>
  );
}

/** Under the worship and closing verse settings: today's Quiet time run through with them, to try. */
function TryQuietTime({ plan }: { plan: Plan }) {
  const startQuiet = useStartQuietTime();
  const tdy = todayIfOngoing(plan);
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, marginTop: -4 }}>
      <span className="n" style={{ marginInlineEnd: "auto" }}>
        {t("Try today's Quiet time in this order, without ticking anything off or marking the day read.")}
      </span>
      <button
        className="btn small"
        type="button"
        disabled={!tdy?.parts.length}
        title={t("Go through today's Quiet time, without ticking anything off or marking the day read")}
        onClick={() => tdy && startQuiet(plan, tdy.parts, false, true)}
      >
        <Play size={11} />
        {t("Try it now")}
      </button>
      <button
        className="btn small"
        type="button"
        disabled={!tdy?.parts.length}
        title={t("The same, with the readings read aloud and the songs starting by themselves")}
        onClick={() => tdy && startQuiet(plan, tdy.parts, true, true)}
      >
        <Icon name="speaker" size={12} />
        {t("Try it with audio")}
      </button>
    </div>
  );
}

/** Under the progress bar: the streak, the best one, and the last week. */
function StreakLine({ plan }: { plan: Plan }) {
  const st = streak(plan);
  const days = (n: number) =>
    plan.kind === "sequence" && plan.weekdaysOnly ? pn(n, "{n} weekday", "{n} weekdays") : pn(n, "{n} day", "{n} days");
  return (
    <div style={{ display: "flex", gap: 18, flexWrap: "wrap", fontSize: 12.5, color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>
      <span title={st.today || !st.current ? undefined : t("Read today to keep it going")}>
        <b style={{ color: st.current ? "var(--text)" : undefined }}>{days(st.current)}</b> {t("in a row")}
        {st.current && !st.today ? ` ${t("· read today to keep it going")}` : ""}
      </span>
      <span>
        {t("Best")} <b style={{ color: "var(--text)" }}>{days(st.best)}</b>
      </span>
      <span>
        <b style={{ color: "var(--text)" }}>{st.week}</b>{" "}
        {plan.kind === "sequence" && plan.weekdaysOnly ? t("of the last 7 weekdays") : t("of the last 7 days")}
      </span>
    </div>
  );
}

/** Today's reading: its parts to open, Read and Read with audio, marking it read, and questions to ask before reading. */
function TodayCard({ plan, update }: { plan: Plan; update: (p: Plan) => void }) {
  const app = useApp();
  const canAsk = useAssistant().available;
  const startQuiet = useStartQuietTime();
  const partsDone = doneToday(plan, progressKey(plan, today()));
  const tdy = todayFor(plan);
  const seq = plan.kind === "sequence" ? plan : null;
  const tk = ymd(today());
  // Today as it is when clicked; said only when it changed something.
  const markRead = () => {
    if (!plan) return;
    const p = plan.kind === "ppo" ? markPpoRead(plan, today()) : markDayRead(plan, today());
    if (p === plan) return;
    update(p);
    app.toast(t("Marked as read"));
  };
  const unmarkRead = () => {
    if (!plan) return;
    const p = unmarkDayRead(plan, today());
    if (p === plan) return;
    update(p);
    app.toast(t("Marked as unread"));
  };
  const toPlanBible = () => readInPlanBible(app, plan);
  const openPart = (i = 0) => {
    const x = tdy.parts[i];
    if (x) {
      toPlanBible();
      app.open({ book: x.b, chapter: x.c, verse: x.v, to: x.v2 }, "read");
    }
  };
  return (
    <div
      className="card"
      style={{
        padding: "22px 24px",
        display: "flex",
        flexDirection: "column",
        gap: 12,
        background: "var(--accentsoft)",
        borderColor: "var(--ring)",
      }}
    >
      <div className="label" style={{ color: "var(--accent)" }}>
        {plan.kind === "ppo"
          ? t("Today · {date}", { date: fmtLong(today()) })
          : firstUndone(seq!) < 0
            ? t("Finished")
            : t("Next · day {n}", { n: firstUndone(seq!) + 1 })}
      </div>
      {/* Side by side, wrapping, so a day of three readings doesn't make the card three lines taller. */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 8, rowGap: 2 }}>
        {tdy.parts.map((x, i) => {
          const read = Array.from({ length: (x.c2 ?? x.c) - x.c + 1 }, (_, k) => `${x.b}.${x.c + k}`).every((k) => partsDone.includes(k));
          return (
            <button
              key={i}
              type="button"
              className="partlink"
              title={t("Open {ref} in the {bible}", {
                ref: psalmLabel(fmtRefUI(partRef(x))),
                bible: app.mod("bible", plan.bible)?.abbrev ?? t("plan's Bible"),
              })}
              onClick={() => openPart(i)}
              style={{
                border: 0,
                padding: "2px 8px",
                // Each one's text in line with the label above, its hover box reaching out past it.
                margin: "0 0 0 -8px",
                borderRadius: 8,
                textAlign: "start",
                cursor: "pointer",
                font: `500 ${tdy.parts.length > 1 ? 28 : 40}px/1.15 var(--display)`,
                color: read ? "var(--muted)" : "var(--text)",
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              {psalmLabel(fmtRefUI(partRef(x)))}
              {read && <Icon name="check" size={20} style={{ color: "var(--good)" }} />}
              {i < tdy.parts.length - 1 && <span style={{ color: "var(--muted)", marginInlineStart: 6 }}>·</span>}
            </button>
          );
        })}
      </div>
      {plan.kind === "ppo" && plan.doneDates.includes(tk) && (
        <div style={{ color: "var(--good)", display: "flex", gap: 6, alignItems: "center" }}>
          <Icon name="check" />
          {t("Read today")}
        </div>
      )}
      <div style={{ display: "flex", gap: 8, marginTop: "auto", flexWrap: "wrap" }}>
        <button
          className="btn primary"
          type="button"
          style={{ height: 34, padding: "0 16px" }}
          title={t("Step through today's readings and devotionals")}
          onClick={() => tdy && startQuiet(plan, tdy.parts, false)}
        >
          <Icon name="read" />
          {t("Read")}
        </button>
        <button
          className="btn"
          type="button"
          style={{ height: 34 }}
          title={t("Read today's readings and devotionals aloud, one after another")}
          onClick={() => tdy && startQuiet(plan, tdy.parts, true)}
        >
          <Play size={12} />
          {t("Read with audio")}
        </button>
        {/* Once today is marked, the button undoes it. A sequence plan can still mark another
            day read (catching up), so it keeps both. */}
        {readOn(plan, today()) && (
          <button
            className="btn"
            type="button"
            style={{ height: 34, marginInlineStart: "auto" }}
            title={t("Undo today's mark: the plan goes back to where it was")}
            onClick={unmarkRead}
          >
            <Icon name="x" />
            {t("Mark as unread")}
          </button>
        )}
        {!(plan.kind === "ppo" && plan.doneDates.includes(tk)) && (
          <button
            className="btn"
            type="button"
            style={{ height: 34, marginInlineStart: readOn(plan, today()) ? undefined : "auto" }}
            onClick={markRead}
          >
            <Icon name="check" />
            {t("Mark as read")}
          </button>
        )}
      </div>
      {canAsk && tdy.parts[0] && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
          <span style={{ color: "var(--accent)", display: "inline-flex" }}>
            <Icon name="chat" />
          </span>
          {[
            `Background before I read ${fmtRef(partRef(tdy.parts[tdy.parts.length - 1]))}`,
            `What to look for in ${fmtRef(partRef(tdy.parts[tdy.parts.length - 1]))}`,
          ].map((s) => (
            <button
              key={s}
              type="button"
              className="chip"
              onClick={() => {
                const x = tdy.parts[tdy.parts.length - 1];
                toPlanBible();
                app.open({ book: x.b, chapter: x.c });
                app.setPending({ ask: s });
              }}
            >
              {s.replace(/ (Psalms?|Proverbs) .*$/, "")}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** A month of the plan: the days read marked, each day's reading in its tooltip, opened by a click. */
function PlanCalendar({ plan }: { plan: Plan }) {
  const app = useApp();
  const [month, setMonth] = useState(() => {
    const d = today();
    d.setDate(1);
    return d;
  });
  const toPlanBible = () => readInPlanBible(app, plan);
  // Days to mark on the calendar.
  const doneDays = useMemo(() => {
    const s = new Set<string>();
    if (plan.kind === "ppo") plan.doneDates.forEach((d) => s.add(d));
    else plan.done.forEach((i) => s.add(ymd(dateOf(plan, i))));
    return s;
  }, [plan]);
  // What a Psalm-and-Proverb plan read on each day it was read, for the calendar's tooltips.
  const ppoRead = useMemo(() => (plan.kind === "ppo" ? ppoHistory(plan) : null), [plan]);
  const first = new Date(month);
  const lead = (first.getDay() + 6) % 7;
  const dim = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array(lead).fill(null),
    ...Array.from({ length: dim }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1)),
  ];
  const tk = ymd(today());
  const readingFor = (d: Date) => {
    if (plan.kind === "ppo") return null;
    const i = indexOn(plan, d);
    return i >= 0 && i < plan.days.length && ymd(dateOf(plan, i)) === ymd(d) ? plan.days[i] : null;
  };
  return (
    <div className="card" style={{ padding: "16px 18px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
        <b>{month.toLocaleDateString(intlLocale(), { month: "long", year: "numeric" })}</b>
        <button
          className="ibtn"
          type="button"
          aria-label={t("Previous month")}
          style={{ marginInlineStart: "auto" }}
          onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
        >
          <Icon name="back" />
        </button>
        <button
          className="ibtn"
          type="button"
          aria-label={t("Next month")}
          onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
        >
          <Icon name="fwd" />
        </button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0,1fr))", gap: 4 }}>
        {[t("Mon"), t("Tue"), t("Wed"), t("Thu"), t("Fri"), t("Sat"), t("Sun")].map((d) => (
          <span key={d} style={{ fontSize: 11, color: "var(--muted)", textAlign: "center" }}>
            {d}
          </span>
        ))}
        {cells.map((d, k) => {
          if (!d) return <span key={k} />;
          const key = ymd(d),
            done = doneDays.has(key),
            isToday = key === tk;
          const r = readingFor(d) ?? ppoRead?.get(key) ?? null;
          return (
            <button
              key={k}
              type="button"
              title={r ? (done ? t("Read: {reading}", { reading: dayLabel(r) }) : dayLabel(r)) : undefined}
              disabled={!r && plan.kind !== "ppo"}
              onClick={() => {
                if (r) {
                  toPlanBible();
                  app.open({ book: r[0].b, chapter: r[0].c }, "read");
                }
              }}
              style={{
                height: 38,
                borderRadius: 8,
                border: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 2,
                fontSize: 12,
                fontVariantNumeric: "tabular-nums",
                cursor: r ? "pointer" : "default",
                color: isToday ? "var(--accent)" : done ? "var(--text)" : "var(--muted)",
                fontWeight: isToday ? 700 : 400,
                background: isToday ? "var(--accentsoft)" : "transparent",
                boxShadow: isToday ? "inset 0 0 0 1.5px var(--accent)" : undefined,
              }}
            >
              {d.getDate()}
              <span style={{ width: 5, height: 5, borderRadius: "50%", background: done ? "var(--accent)" : "transparent" }} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The next week's readings. */
function ComingUp({ plan }: { plan: Plan }) {
  // From the reading day it is now, so a screen left open moves on with it.
  const day = useReadingDay();
  const upcoming = useMemo(() => {
    if (plan.kind === "ppo")
      return ppoUpcoming(plan, parseYmd(day), 6).map((x) => ({
        date: x.date,
        label: x.parts.map((p) => psalmLabel(fmtRefUI(partRef(p)))).join(" · "),
      }));
    const i = firstUndone(plan);
    if (i < 0) return [];
    return plan.days.slice(i + 1, i + 7).map((d, k) => ({ date: dateOf(plan, i + 1 + k), label: dayLabel(d) }));
  }, [plan, day]);
  return (
    <div className="card" style={{ padding: "12px 18px" }}>
      <div className="label" style={{ padding: "4px 4px 6px" }}>
        {t("Coming up")}
      </div>
      {upcoming.map((u) => (
        <div
          key={u.date.toISOString()}
          style={{
            display: "grid",
            gridTemplateColumns: "120px minmax(0,1fr)",
            gap: 12,
            alignItems: "center",
            minHeight: 40,
            padding: "0 4px",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <span style={{ color: "var(--muted)" }}>{fmtDay(u.date)}</span>
          <b style={{ font: "600 16px var(--display)" }}>{u.label}</b>
        </div>
      ))}
      {!upcoming.length && (
        <div className="n" style={{ padding: 4 }}>
          {t("Nothing more: the plan is finished.")}
        </div>
      )}
    </div>
  );
}

/** One of a few choices, as a radio button with its name and what it means. */
function ChoiceCard({ on, title, meta, onClick }: { on: boolean; title: string; meta: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      style={{
        display: "grid",
        gridTemplateColumns: "18px minmax(0,1fr)",
        gap: 10,
        padding: "10px 12px",
        borderRadius: 9,
        border: `1px solid ${on ? "var(--ring)" : "transparent"}`,
        background: on ? "var(--accentsoft)" : "transparent",
        cursor: "pointer",
        textAlign: "start",
        width: "100%",
      }}
    >
      <span
        style={{
          width: 14,
          height: 14,
          borderRadius: "50%",
          border: on ? "4px solid var(--accent)" : "1.5px solid var(--track)",
          marginTop: 2,
        }}
      />
      <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <b style={{ fontSize: 13 }}>{title}</b>
        <span className="hint" style={{ fontSize: 12 }}>
          {meta}
        </span>
      </span>
    </button>
  );
}
