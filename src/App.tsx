// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { useEffect, useRef, useState } from "react";
import { CompareScreen } from "./Compare";
import { JournalScreen } from "./Journal";
import { KjvHistoryScreen } from "./KjvHistory";
import { LibraryScreen } from "./Library";
import { PlansScreen } from "./PlansScreen";
import { SearchScreen } from "./Search";
import { SettingsScreen } from "./Settings";
import { WordStudyScreen } from "./WordStudy";
import { Palette } from "./Palette";
import { PlayerBar, ReadScreen } from "./Read";
import { DocReader } from "./DocReader";
import { HelpDrawer } from "./Help";
import { WebPage } from "./WebPage";
import { WindowControls } from "./WindowControls";
import { LyricsPage } from "./LyricsPage";
import { StrongsHover } from "./WordLookup";
import { QuietTime, useWorshipAhead } from "./QuietTime";
import { SCREEN_KEYS, Sidebar } from "./Shell";
import { PrayerScreen } from "./PrayerScreen";
import { NoVoiceHost, PlayerProvider, usePlayer } from "./speech";
import { runScene } from "./scene";
import { AppProvider, READ_SIZE, useApp } from "./state";
import { useKeepAwake } from "./awake";
import { t } from "./i18n";
import { playingOurs, useMusicState, useOurSongs } from "./music";
import { listen } from "@tauri-apps/api/event";
import { useIdlePointer } from "./pointer";
import { hideSplash } from "./splash";
import { useTray } from "./tray";
import { ConfirmHost, Tooltips, WordHoverBox } from "./ui";
import { UpdateDialog } from "./Update";
import { WelcomeDialog } from "./Welcome";
import { cmdKey, isMac } from "./keys";

function Screens() {
  const app = useApp();
  useTray();
  useWorshipAhead();
  // The screen stays awake through Quiet time, and while Read or Compare is in front.
  const [front, setFront] = useState(() => document.hasFocus());
  useEffect(() => {
    const on = () => setFront(true);
    const off = () => setFront(false);
    window.addEventListener("focus", on);
    window.addEventListener("blur", off);
    return () => {
      window.removeEventListener("focus", on);
      window.removeEventListener("blur", off);
    };
  }, []);
  // On Read and Compare, and in Quiet time, only until ten minutes pass with no mouse, keys or
  // scrolling (or a new part of Quiet time), so a window left overnight lets the Mac sleep; closing
  // the window counts as idle at once. Reading aloud and our songs playing in Music keep it awake on
  // their own (speech.tsx, below).
  const [idle, setIdle] = useState(false);
  const pokeRef = useRef(() => {});
  useEffect(() => {
    let t = 0;
    const poke = () => {
      setIdle(false);
      window.clearTimeout(t);
      t = window.setTimeout(() => setIdle(true), 10 * 60_000);
    };
    const evs = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"];
    evs.forEach((e) => window.addEventListener(e, poke, { capture: true, passive: true }));
    window.addEventListener("focus", poke);
    pokeRef.current = poke;
    poke();
    const closed = listen("main-window-closed", () => {
      window.clearTimeout(t);
      setIdle(true);
    });
    return () => {
      window.clearTimeout(t);
      evs.forEach((e) => window.removeEventListener(e, poke, { capture: true }));
      window.removeEventListener("focus", poke);
      closed.then((f) => f());
    };
  }, []);
  // A part of Quiet time moving on by itself (a timer, a reading finishing) counts as use.
  useEffect(() => {
    if (app.session) pokeRef.current();
  }, [app.session?.i, app.session?.started]); // eslint-disable-line react-hooks/exhaustive-deps
  useKeepAwake("reading", front && !idle && (app.screen === "read" || app.screen === "compare"));
  useKeepAwake("Quiet time", !!app.session && !idle);
  // Songs we put on in Music: awake while they play, watched until they stop, Music plays something
  // else, or they stay paused ten minutes (music.ts).
  const oursAt = useOurSongs();
  const song = useMusicState(oursAt > 0).now;
  const songOn = oursAt > 0 && !!song?.ours && song.state === "playing";
  useKeepAwake("worship", songOn);
  const songRef = useRef(song);
  songRef.current = song;
  useEffect(() => {
    if (!oursAt || songOn) return;
    // Stopped or something else playing ends it, once Music has had a few seconds to start them.
    const gone = window.setTimeout(
      () => {
        const x = songRef.current;
        if (!x || !x.ours || x.state === "stopped") playingOurs(false);
      },
      Math.max(0, oursAt + 5000 - Date.now()),
    );
    const paused = window.setTimeout(() => playingOurs(false), 10 * 60_000);
    return () => {
      window.clearTimeout(gone);
      window.clearTimeout(paused);
    };
  }, [oursAt, songOn, song?.ours, song?.state]);
  const [focus, setFocus] = useState(false);
  // In focus mode on Read (a chapter, a book), and on the Lyrics page always, the pointer goes when
  // the mouse is still. Not over an online devotional: its page is a frame, whose mouse moves
  // aren't heard here.
  useIdlePointer(app.screen === "read" && !app.doc?.url && (focus || app.doc?.view === "lyrics"));
  const [palette, setPalette] = useState(false);
  const [rescanError, setRescanError] = useState<string | null>(null);

  const player = usePlayer();
  useEffect(() => {
    if (app.lib) hideSplash();
  }, [app.lib]);
  // Screenshot mode only (TES_SCENE); otherwise it finds no scene and does nothing.
  useEffect(() => {
    if (app.lib) runScene(app, player.still);
  }, [app.lib]); // eslint-disable-line react-hooks/exhaustive-deps

  // ⌘1–⌘8 switch screens, ⌘K opens the palette, ⌘, Settings, ⌘. focus mode, ⌘[ ⌘] history,
  // ⌘+ ⌘− the reading text size (as its slider does). Listened for once, with the app as it is now.
  const appRef = useRef(app);
  appRef.current = app;
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const app = appRef.current;
      if (!cmdKey(e)) return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= SCREEN_KEYS.length) {
        app.go(SCREEN_KEYS[n - 1]);
        setFocus(false);
        e.preventDefault();
      } else if (e.key === "k") {
        setPalette(true);
        e.preventDefault();
      } else if (e.key === ",") {
        app.go("settings");
        e.preventDefault();
      } else if (e.key === ".") {
        if (app.screen !== "journal") app.go("read");
        setFocus((f) => !f);
        e.preventDefault();
      } else if (e.key === "[") {
        app.back();
        e.preventDefault();
      } else if (e.key === "]") {
        app.forward();
        e.preventDefault();
      } else if ((e.key === "=" || e.key === "+" || e.key === "-") && app.screen === "read" && app.doc?.url) {
        // An online devotional's page: its own size, kept for that site.
        const id = app.doc.module;
        const z = Math.round(((app.settings.webZoom[id] ?? 1) + (e.key === "-" ? -0.1 : 0.1)) * 10) / 10;
        if (z >= 0.5 && z <= 2.5) app.set({ webZoom: { ...app.settings.webZoom, [id]: z } });
        e.preventDefault();
      } else if (e.key === "=" || e.key === "+" || e.key === "-") {
        const size = app.settings.readSize + (e.key === "-" ? -1 : 1);
        if (size >= READ_SIZE.min && size <= READ_SIZE.max) app.set({ readSize: size });
        e.preventDefault();
      } else if (e.key === "\\") {
        app.set({ studyPane: !app.settings.studyPane });
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  // A Getting started step's ⌘K button (Help.tsx runAction).
  useEffect(() => {
    const open = () => setPalette(true);
    window.addEventListener("open-palette", open);
    return () => window.removeEventListener("open-palette", open);
  }, []);

  if (!app.lib) return null;
  if (!app.bibles.length) {
    return (
      <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", padding: 40 }} className="drag">
        <div className="card" style={{ maxWidth: 520, padding: 28, display: "flex", flexDirection: "column", gap: 10 }}>
          <h1 style={{ margin: 0, font: "500 28px var(--display)" }}>{t("No Bibles found")}</h1>
          <p style={{ margin: 0, color: "var(--muted)" }}>
            {isMac
              ? t(
                  "Two-edged Sword reads Bibles and books from these folders. Copy a module into the first, or download one in e-Sword X, then press Rescan.",
                )
              : t("Two-edged Sword reads Bibles and books from these folders. Copy a module into the first then press Rescan.")}
          </p>
          {app.lib.dirs.map((d) => (
            <code key={d.source} style={{ fontSize: 12, color: "var(--muted)" }}>
              {d.path}
            </code>
          ))}
          <div>
            <button
              className="btn primary"
              type="button"
              onClick={() => {
                setRescanError(null);
                app.rescan().catch((e) => setRescanError(t("Couldn't rescan: {error}", { error: String(e) })));
              }}
            >
              {t("Rescan")}
            </button>
          </div>
          {rescanError && <p style={{ margin: 0, color: "var(--muted)" }}>{rescanError}</p>}
        </div>
        <WindowControls />
      </div>
    );
  }
  const screen = app.screen;
  const openPalette = () => setPalette(true);
  // Focus mode is Read's and the Journal's: the sidebar goes, and so do their side panes.
  const focused = focus && (screen === "read" || screen === "journal");
  return (
    <div className={`shell ${focused ? "nosidebar" : ""}`}>
      {!focused && <Sidebar />}
      {screen === "read" && app.doc?.url && <WebPage focus={focus} setFocus={setFocus} />}
      {screen === "read" && app.doc?.view === "lyrics" && <LyricsPage focus={focus} setFocus={setFocus} />}
      {screen === "read" && app.doc && !app.doc.url && !app.doc.view && (
        <DocReader focus={focus} setFocus={setFocus} openPalette={openPalette} />
      )}
      {screen === "read" && !app.doc && <ReadScreen focus={focus} setFocus={setFocus} openPalette={openPalette} />}
      {screen === "compare" && <CompareScreen openPalette={openPalette} />}
      {screen === "search" && <SearchScreen />}
      {screen === "word" && <WordStudyScreen />}
      {screen === "journal" && <JournalScreen openPalette={openPalette} focus={focus} setFocus={setFocus} />}
      {screen === "plans" && <PlansScreen openPalette={openPalette} />}
      {screen === "prayer" && <PrayerScreen openPalette={openPalette} />}
      {screen === "library" && <LibraryScreen />}
      {screen === "history" && <KjvHistoryScreen />}
      {screen === "settings" && <SettingsScreen />}
      {(screen !== "read" || app.doc) && <PlayerBar focus={focused} />}
      {palette && <Palette onClose={() => setPalette(false)} onAsk={() => app.setPending({ ask: "" })} />}
      {app.toastMsg && (
        <div className="toast" role="status">
          {app.toastMsg}
          {app.toastUndo && (
            <button type="button" className="toastundo" onClick={app.toastUndo}>
              {t("Undo")}
            </button>
          )}
        </div>
      )}
      <HelpDrawer />
      <StrongsHover />
      <Tooltips />
      <WordHoverBox />
      <QuietTime focus={focus && screen === "read"} />
      <UpdateDialog />
      <ConfirmHost />
      <NoVoiceHost />
      <WelcomeDialog />
      <WindowControls />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <PlayerProvider>
        <Screens />
      </PlayerProvider>
    </AppProvider>
  );
}
