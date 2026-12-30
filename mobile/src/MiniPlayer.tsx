// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { fmtRefUI } from "../../src/booknames";
import { t } from "../../src/i18n";
import { Icon } from "./icons";
import { player, usePlayer } from "./player";

/** The controls while something is read aloud: at the foot of Read, and of an online devotional's page over it. */
export function MiniPlayer() {
  const pl = usePlayer();
  if (!pl.on) return null;
  return (
    <div className="miniplayer" role="region" aria-label={t("Listening")}>
      <button
        className="round"
        aria-label={pl.paused ? t("Play") : t("Pause")}
        onClick={() => (pl.paused ? player.resume() : player.pause())}
      >
        <Icon name={pl.paused ? "play" : "pause"} size={20} />
      </button>
      <span style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <span className="t" dir={pl.doc ? "auto" : undefined}>
          {pl.doc ? pl.doc.chapter || pl.doc.title : fmtRefUI({ book: pl.book, chapter: pl.chapter, verse: pl.verse })}
        </span>
        <span className="s">{pl.paused ? t("Paused") : t("Listening")}</span>
      </span>
      <button className="mini" aria-label={t("Speed")} onClick={player.faster}>
        {pl.speed}×
      </button>
      <button className="mini" aria-label={t("Sleep timer")} onClick={player.sleeper}>
        {pl.sleep === "off" ? t("Sleep") : pl.sleep === "chapter" ? t("End of ch.") : t("{n} min", { n: +pl.sleep })}
      </button>
      <button className="round" aria-label={t("Stop")} onClick={player.stop}>
        <Icon name="stop" size={18} />
      </button>
    </div>
  );
}
