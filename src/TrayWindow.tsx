// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The menu-bar window (src-tauri/src/tray.rs opens it under the icon): today's reading and how the
// plan stands, Start Quiet time, the few things worth doing from the menu bar with their keys, and
// the reminder and Open at Login switches. What it shows comes from the main window (src/tray.tsx);
// what is chosen goes back through Rust.

import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow, LogicalSize } from "@tauri-apps/api/window";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, TrayInfo, TrayState } from "./api";
import { Icon, Sword } from "./icons";
import { READ_FONTS, ReadFont } from "./state";
import { Lang, pn, setLang, t, useT } from "./i18n";
import { Switch } from "./ui";
import { cmdKey, isMac, shortcut } from "./keys";

const WIDTH = 340;

/** The headline and the line under it. The app's name stays as it is. */
function trayStatus(s: TrayState | null): { headline: string; sub: string } {
  if (!s) return { headline: "Two-edged Sword", sub: t("Starting…") };
  if (!s.plan || !s.today) return { headline: t("No reading plan"), sub: t("Choose one in Plans to read a little every day") };
  const where = [s.plan, s.progress].filter(Boolean).join(" · ");
  if (s.done)
    return {
      headline: t("Today's reading is done"),
      sub: s.streak > 1 ? pn(s.streak, "{n} day in a row · {plan}", "{n} days in a row · {plan}", { plan: s.plan }) : where,
    };
  const late = s.behind > 0 ? ` · ${pn(s.behind, "{n} day behind", "{n} days behind")}` : "";
  return { headline: s.today, sub: where + late };
}

const hide = () => void getCurrentWindow().hide();
const act = (id: string) => void api.trayDo(id).catch((e) => console.error("tray", e));

function Item({ label, keys, icon, id, strong }: { label: string; keys?: string; icon: string; id: string; strong?: boolean }) {
  return (
    <button
      type="button"
      className={`tray-item${strong ? " strong" : ""}`}
      title={keys ? `${label} (${keys})` : label}
      onClick={() => act(id)}
    >
      <Icon name={icon} size={14} />
      <span className="grow ell">{label}</span>
      {keys && <span className="kbd">{keys}</span>}
    </button>
  );
}

/** The theme and reading font chosen in Settings (headings follow the reading font, as in the main
 *  window), which the main window may have changed since this one last opened. */
async function applyTheme() {
  const saved = await api.storeRead<{ theme?: string; readFont?: ReadFont; language?: Lang }>("settings").catch(() => null);
  // A screenshot scene's settings (its theme), which aren't saved.
  const sc = await api.scene().catch(() => null);
  let scene: { settings?: object } = {};
  try {
    scene = sc ? JSON.parse(sc) : {};
  } catch {
    // not a scene this window can use: the saved settings stand
  }
  const s = { ...saved, ...scene?.settings };
  if (s?.language) setLang(s.language);
  const t = s?.theme ?? "auto";
  if (t === "auto") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", t);
  const stack = READ_FONTS[s?.readFont as ReadFont]?.stack ?? READ_FONTS.atkinson.stack;
  document.documentElement.style.setProperty("--serif", stack);
  document.documentElement.style.setProperty("--display", stack);
}

export function TrayWindow() {
  // No AppProvider here: subscribing to the language is what re-renders this window when it changes.
  useT();
  const [info, setInfo] = useState<TrayInfo | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const refresh = useCallback(
    () =>
      void api
        .trayInfo()
        .then(setInfo)
        .catch((e) => {
          console.error("tray", e);
          // Still something to show: the window's choices work without the plan's state.
          setInfo((i) => i ?? { state: null, loginAvailable: false, login: false });
        }),
    [],
  );

  useEffect(() => {
    void applyTheme();
    const offs = [
      listen("tray-opened", () => {
        void applyTheme();
        refresh();
      }),
      listen("tray-state", refresh),
    ].map((p) =>
      p.catch((e) => {
        console.error("tray", e);
        return null;
      }),
    );
    // Read once both are listening, so a state sent meanwhile isn't missed.
    void Promise.all(offs).then(refresh);
    return () => offs.forEach((o) => void o.then((f) => f?.()));
  }, [refresh]);

  // Its keys while it's open.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") return hide();
      if (e.key === "Enter" && !cmdKey(e)) return act(e.altKey ? "quiet-audio" : "quiet");
      if (!cmdKey(e)) return;
      const id = (
        {
          o: "open",
          r: "continue",
          j: "journal",
          f: "search",
          p: "plans",
          ",": "settings",
          q: "quit",
          ...(isMac ? {} : { "?": "help" }),
        } as Record<string, string>
      )[e.key.toLowerCase()];
      if (id) {
        e.preventDefault();
        act(id);
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  // The window is as tall as what it shows.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(
      () =>
        void getCurrentWindow()
          .setSize(new LogicalSize(WIDTH, Math.ceil(el.getBoundingClientRect().height)))
          .catch(() => {}),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, [info !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!info) return null;
  const s = info.state;
  const { headline, sub } = trayStatus(s);
  const hasPlan = !!s?.plan && !!s.today;
  return (
    <div ref={box} className="traywin">
      <div className="tray-head">
        <span className="tray-mark">
          <Sword size={30} />
        </span>
        <div className="tray-titles">
          <div className={`tray-title ell${s?.done ? " done" : ""}`}>
            {s?.done && <Icon name="check" size={15} />}
            {headline}
          </div>
          <div className="tray-sub ell">{sub}</div>
        </div>
      </div>
      {hasPlan && (
        <>
          <div className="tray-progress" title={t("{pct}% of {plan}", { pct: s.pct, plan: s.plan ?? "" })}>
            <i style={{ width: `${Math.max(2, s.pct)}%` }} />
          </div>
          <div className="tray-tiles">
            {(
              [
                [t("Streak"), s.streak, s.best > s.streak ? t("best {n}", { n: s.best }) : pn(s.streak, "day", "days")],
                [t("This week"), `${s.week}/7`, t("days read")],
                [t("Plan"), `${s.pct}%`, s.progress ?? ""],
              ] as const
            ).map(([label, n, note]) => (
              <button key={label} type="button" className="tray-tile" title={t("Open Plans")} onClick={() => act("plans")}>
                <span className="lbl">{label}</span>
                <b>{n}</b>
                <span className="note ell">{note}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <div className="tray-cta">
        {hasPlan && !s.done ? (
          <div className="tray-go-row">
            <button type="button" className="btn primary tray-go" onClick={() => act("quiet")}>
              <Icon name="plans" size={14} />
              {t("Start Quiet time")}
              <span className="kbd">{shortcut("↩")}</span>
            </button>
            <button
              type="button"
              className="btn primary tray-go tray-audio"
              aria-label={t("Start Quiet time read with audio")}
              title={shortcut(t("Start Quiet time read with audio (⌥↩)"))}
              onClick={() => act("quiet-audio")}
            >
              <Icon name="speaker" size={14} />
            </button>
          </div>
        ) : (
          <button type="button" className="btn tray-go" onClick={() => act("plans")}>
            <Icon name="plans" size={14} />
            {hasPlan ? t("See the plan") : t("Choose a plan")}
          </button>
        )}
      </div>
      <div className="tray-sec tray-list">
        <Item
          icon="read"
          label={s?.reading ? t("Continue reading {reading}", { reading: s.reading }) : t("Continue reading")}
          keys={shortcut("⌘R")}
          id="continue"
        />
        <Item icon="journal" label={t("New journal entry")} keys={shortcut("⌘J")} id="journal" />
        <Item icon="search" label={t("Search the Bible")} keys={shortcut("⌘F")} id="search" />
      </div>
      <div className="tray-sec tray-switches">
        <div className="tray-switch">
          <Icon name="clock" size={14} />
          <span className="grow">{s?.reminderTime ? t("Daily reminder at {time}", { time: s.reminderTime }) : t("Daily reminder")}</span>
          <Switch on={!!s?.reminder} onChange={() => act("reminder")} />
        </div>
        {info.loginAvailable && (
          <div className="tray-switch">
            <Icon name="power" size={14} />
            <span className="grow">{t("Open at login")}</span>
            <Switch on={info.login} onChange={() => void api.trayDo("login").then(refresh, (e) => console.error("tray", e))} />
          </div>
        )}
      </div>
      <div className="tray-sec tray-list">
        <Item icon="bible" label={t("Open Two-edged Sword")} keys={shortcut("⌘O")} strong id="open" />
        <Item icon="settings" label={t("Settings…")} keys={shortcut("⌘,")} id="settings" />
        {/* macOS has these in its menus; Windows' app has none. */}
        {!isMac && <Item icon="help" label={t("Help")} keys={shortcut("⌘?")} id="help" />}
        {!isMac && <Item icon="refresh" label={t("Check for Updates…")} id="updates" />}
        <Item icon="x" label={t("Quit")} keys={shortcut("⌘Q")} id="quit" />
      </div>
    </div>
  );
}
