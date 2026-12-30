// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Screenshot mode. tools/screenshots.py launches the app with a scene in TES_SCENE (scenes are in
// tools/screenshots/scenes.json); the app sets it up and saves nothing, so the user's settings,
// chats and place are untouched. Outside screenshot mode none of this runs.

import type { PrayerList } from "./prayer";
import { api, JournalEntry, setReadOnly, setSceneJournal, setSceneTips } from "./api";
import { setSceneChat } from "./Ask";
import { assistantChecked } from "./assistant";
import { openHelp } from "./Help";
import { Chat, Loc, Pending, Screen, Session, Settings, useApp } from "./state";
import type { PlayerState } from "./speech";
import { setSceneVariances, VarianceFile } from "./variances";
import { SceneSong, setSceneSong } from "./lyrics";
import { setSceneVision } from "./Visions";
import { installSceneClock } from "./sceneClock";
import { Picked, setSceneChapterSongs } from "./worship";
import { setSceneUpdate, UpdateShown } from "./Update";
import { today as startOfToday, ymd } from "./plans";
import { setSceneDevices } from "./syncDevices";
import type { Device } from "./syncStatus";
import { isMac } from "./keys";

interface Scene {
  name: string;
  /** How long to wait between its steps, as a part of the usual (the translation page, translate/, hurries). */
  pace?: number;
  /** Tooltips show on hovering, as in the app itself: the translation page is used, not just looked at. */
  tips?: boolean;
  settings?: Partial<Settings>;
  screen?: Screen;
  loc?: Loc;
  /** A Strong's number for Word Study. */
  word?: string;
  /** Text for Search. */
  search?: string;
  /** A chat to show in the Ask panel, instead of asking a model. */
  chat?: Chat;
  /** The player, shown at this place without speaking. */
  player?: Partial<PlayerState>;
  /** Scroll the study pane back to the top once the page settles (an Ask chat opens scrolled to its end). */
  scrollTop?: boolean;
  /** Scroll this CSS selector into view once the page settles (a row low on a long screen). */
  scrollTo?: string;
  /** Asked for after the rest has settled, as a click elsewhere would (a dictionary article, a question). */
  pending?: Pending;
  /** A reference book or devotional to open, at a chapter (and, with para, a paragraph). */
  doc?: { module: string; title: string; kind?: "reference" | "devotional"; para?: number };
  /** Click this paragraph of the open book once it has loaded, selecting it. */
  selectPara?: number;
  /** A Quiet time session to show (its worship songs already chosen, say). */
  session?: Omit<Session, "started">;
  /** Journal entries shown instead of the user's (from entriesFile). */
  entries?: JournalEntry[];
  /** A prayer list shown instead of the user's (from prayerFile). */
  prayer?: PrayerList;
  /** A journal entry to open, by id. */
  journal?: string;
  /** The help drawer open, at the screen's section. */
  help?: boolean;
  /** A CSS selector clicked after that (a toolbar button, say), to show what it does. */
  click?: string | string[];
  /** Before `click`: a click on the first place this text is shown (a misspelled word, say). */
  clickText?: string;
  /** Then text typed into a box, as [CSS selector, text] (find's box, say). */
  type?: [string, string];
  /** A translation's differences from the KJV, shown instead of the user's (from variancesFile). */
  variances?: VarianceFile;
  /** A song shown on the Lyrics page, as if playing in Music (from songFile). */
  song?: SceneSong;
  /** The songs Songs for this chapter chooses, instead of asking the assistant (from chapterSongsFile). */
  chapterSongs?: Picked;
  /** Today's reading shown as not yet done (for the menu-bar window's Start Quiet time). */
  unread?: boolean;
  /** Focus mode, as ⌘. turns it on, once the page has settled. */
  focus?: boolean;
  /** The update prompt, with this offer (and download progress) or message, instead of a real update. */
  update?: UpdateShown;
  /** Its frames are taken on a stepped clock (sceneClock.ts): the song's picture waits for them. */
  stepped?: boolean;
  /** The page as it is on Windows: its window buttons, Ctrl and Windows' wording (screenshot.rs
   *  sets the user agent before the page loads). */
  windows?: boolean;
  /** Phones and tablets paired, and how their syncs went (sync.rs's sync_devices), instead of the user's:
   *  none unless given. A time below zero is that many ms before now. */
  syncDevices?: Device[];
}

let started = false;

/** Sets up the scene once the library has loaded; no-op without one. */
export function runScene(app: ReturnType<typeof useApp>, still: (s: Partial<PlayerState>) => void) {
  if (started) return;
  started = true;
  api
    .scene()
    .then((json) => {
      if (!json) return;
      const sc: Scene = JSON.parse(json);
      setReadOnly(true);
      setSceneTips(!!sc.tips);
      installSceneClock();
      if (sc.entries) {
        setSceneJournal(sc.entries);
        // The journal reads them on its next check for changes, which a focus starts: don't wait the
        // 3 seconds between checks, or a slow start opens the entry before they're there.
        for (const ms of [300, 1000, 2000]) window.setTimeout(() => window.dispatchEvent(new Event("focus")), ms);
      }
      if (sc.variances) setSceneVariances(sc.variances);
      if (sc.chapterSongs) setSceneChapterSongs(sc.chapterSongs);
      setSceneDevices(sc.syncDevices ?? []);
      // The steps are timed for the app reading a full library, as nothing says when a screen has settled.
      // A page whose data is all to hand hurries them (`pace`), and hears when the last is done.
      let steps = 0;
      const later = (f: () => void, ms: number) => {
        steps++;
        window.setTimeout(
          () => {
            f();
            if (!--steps) window.dispatchEvent(new Event("scene-done"));
          },
          ms * (sc.pace ?? 1),
        );
      };
      // Give the stored settings and place a moment to load, so the scene is applied on top of them.
      later(() => {
        if (sc.prayer) {
          const l = sc.prayer;
          app.setPrayer(() => l);
        }
        if (sc.chat) {
          const chat = sc.chat;
          app.setChats(() => [chat]);
          setSceneChat(chat.id);
        }
        // The KJV unless the scene says otherwise: never the user's own choice, which may be licensed.
        // Nor the user's highlight names, plans' Bibles or Recent list, which are theirs. Highlights
        // shown and the text at its default size, whatever the user has, so the pictures stay alike.
        app.set({ bible: "kjv", hlNames: {}, showHighlights: true, readSize: 19, ...sc.settings });
        const today = ymd(startOfToday());
        const unread = (d?: string[]) => (sc.unread && d ? d.filter((x) => x !== today) : d);
        app.setPlans((ps) =>
          ps.map((p) =>
            p.kind === "ppo"
              ? { ...p, bible: "kjv", doneDates: unread(p.doneDates)! }
              : { ...p, bible: "kjv", readDates: unread(p.readDates) },
          ),
        );
        const at = new Date().toISOString();
        app.setRecent(
          [
            [43, 3],
            [19, 23],
            [45, 8],
            [23, 53],
            [1, 1],
          ].map(([book, chapter]) => ({ book, chapter, at })),
        );
        if (sc.loc) app.open(sc.loc, sc.screen ?? "read");
        else if (sc.screen) app.go(sc.screen);
        if (sc.doc) app.openDoc(sc.doc.module, sc.doc.title, sc.doc.kind ?? "reference", sc.doc.para);
        if (sc.help) openHelp({});
        // Then text typed into a box. React tracks an input's value itself, so it's set through the
        // native setter and announced.
        const type = () => {
          if (!sc.type) return;
          const [q, text] = sc.type;
          const el = document.querySelector(q) as HTMLInputElement | null;
          if (!el) return;
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(el, text);
          el.dispatchEvent(new Event("input", { bubbles: true }));
        };
        // A real click, with coordinates, at the middle of the text: what caretRangeFromPoint needs.
        // False while it isn't there yet, or is under the splash or out of sight; `last` clicks regardless.
        const clickText = (t: string, last: boolean) => {
          const w = document.createTreeWalker(document.querySelector(".main") ?? document.body, NodeFilter.SHOW_TEXT);
          for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) {
            const i = n.data.indexOf(t);
            if (i < 0) continue;
            const r = document.createRange();
            r.setStart(n, i);
            r.setEnd(n, i + t.length);
            const b = r.getBoundingClientRect(),
              x = b.left + b.width / 2,
              y = b.top + b.height / 2;
            const el = document.elementFromPoint(x, y);
            if (!last && !el?.contains(n)) return false;
            el?.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: x, clientY: y }));
            return true;
          }
          return false;
        };
        // After a journal entry opens (which replaces its editor), and retried until it's there.
        // Several selectors are clicked in turn, each once it's there.
        const click = (qs = sc.click ? ([] as string[]).concat(sc.click) : []) => {
          if (!qs.length) {
            type();
            return;
          }
          const [q, ...rest] = qs;
          const at = Date.now();
          const go = () => {
            const el = document.querySelector(q) as HTMLElement | null;
            if (el) {
              el.click();
              later(() => click(rest), 400);
            } else if (Date.now() - at < 3000) later(go, 200);
          };
          go();
        };
        // Once the assistant check is back too (up to 15s), so the model menu has its models.
        const start = (at = Date.now()) => {
          if (!sc.clickText) click();
          else {
            const last = Date.now() - at > 3000;
            if (clickText(sc.clickText, last) || last) later(click, 700);
            else later(() => start(at), 200);
          }
        };
        const checked = (at = Date.now()) => (assistantChecked() || Date.now() - at > 15000 ? start() : later(() => checked(at), 200));
        if (sc.click || sc.type || sc.clickText) later(() => checked(), sc.journal && sc.entries ? 4300 : 2800);
        if (sc.selectPara) {
          const n = sc.selectPara;
          later(() => (document.querySelector(`[data-seg="${n}"]`) as HTMLElement | null)?.click(), 2000);
        }
        if (sc.session) {
          const x = sc.session;
          later(() => app.setSession({ ...x, started: Date.now() }), 1200);
        }
        // Scene entries arrive with the journal's next check for changes (every 3 seconds).
        if (sc.journal) {
          const id = sc.journal;
          later(() => app.startEntry({ openId: id }), sc.entries ? 3800 : 1200);
        }
        if (sc.word) app.studyWord(sc.word);
        if (sc.search) app.searchText(sc.search);
        if (sc.player) still(sc.player);
        if (sc.song) {
          setSceneSong(sc.song);
          if (sc.song.vision) setSceneVision(sc.song.vision, sc.song.visionAt, false, sc.song.visionDur, !!sc.stepped);
          app.openLyrics();
        }
        if (sc.focus) later(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: ".", metaKey: isMac, ctrlKey: !isMac })), 1500);
        if (sc.update) {
          const u = sc.update;
          later(() => setSceneUpdate(u), 1500);
        }
        if (sc.pending) {
          const x = sc.pending;
          later(() => app.setPending(x), 1500);
        }
        if (sc.scrollTo) {
          const q = sc.scrollTo;
          later(() => document.querySelector(q)?.scrollIntoView({ block: "center" }), 1500);
        }
        if (sc.scrollTop)
          later(
            () =>
              document.querySelectorAll(".study .scroll").forEach((el) => {
                el.scrollTop = 0;
              }),
            1500,
          );
      }, 400);
    })
    .catch(() => {});
}
