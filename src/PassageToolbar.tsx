// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The toolbar over the verses or a book's paragraphs chosen (Read, DocReader): the actions of
// passage.ts, in its order, each as this reader does it.

import { t } from "./i18n";
import { ActionsFor, offered, Passage } from "./passage";
import { HighlightDots } from "./ReaderTools";
import { HlColor, useApp } from "./state";
import { Icon } from "./icons";
import { shortcut } from "./keys";

export function PassageToolbar({
  p,
  current,
  onHighlight,
  bookmarked,
  does,
}: {
  p: Passage;
  current: HlColor | undefined;
  onHighlight: (c: HlColor | null) => void;
  bookmarked: boolean;
  /** What each action does here; null where this reader leaves it out (Ask with no assistant). */
  does: ActionsFor<() => void>;
}) {
  const app = useApp();
  const { settings } = app;
  const verse = p.kind === "verse";
  const button = (key: string, icon: string, title: string, onClick: () => void, label: React.ReactNode, fill?: string) => (
    <button key={key} type="button" className="tb" title={title} onClick={onClick}>
      <Icon name={icon} style={fill ? { fill } : undefined} />
      <span className="lbl">{label}</span>
    </button>
  );
  const keyHint = (k: string) => <span style={{ opacity: 0.6 }}> {k}</span>;
  return (
    <div
      className={`vtool ${verse ? "fold-bible" : "fold-doc"}`}
      dir={verse ? "ltr" : undefined}
      role="toolbar"
      aria-label={verse ? t("Verse actions") : t("Paragraph actions")}
      style={{ top: -44, left: 44 }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Labels show when the column has room, and fold to icons when it doesn't (.lbl, styles.css). */}
      {offered(p, does).map(({ id, it }) => {
        switch (id) {
          case "highlight":
            return [
              <HighlightDots key="hl" current={current} names={settings.hlNames} onPick={onHighlight} />,
              <span key="sep" className="sep" />,
            ];
          case "bookmark":
            return button(
              id,
              "bookmark",
              bookmarked ? t("Remove the bookmark") : verse ? t("Bookmark these verses") : t("Bookmark this paragraph"),
              it,
              bookmarked ? t("Bookmarked") : t("Bookmark"),
              bookmarked ? "currentColor" : "none",
            );
          case "note":
            return verse
              ? button(
                  id,
                  "note",
                  t("Note: a journal entry on these verses (N)"),
                  it,
                  <>
                    {t("Note")}
                    {keyHint("N")}
                  </>,
                )
              : button(id, "note", t("Note: a journal entry quoting this, linked to it"), it, t("Note"));
          case "compare":
            return button(id, "compare", t("Compare these verses in other translations"), it, t("Compare"));
          case "listen":
            return button(id, "speaker", t("Listen from here"), it, t("Listen from here"));
          case "ask":
            return button(id, "chat", verse ? t("Ask about these verses") : t("Ask about this"), it, t("Ask"));
          case "copy": {
            const copy = button(
              id,
              "copy",
              shortcut(
                verse
                  ? settings.copyNumbers
                    ? t("Copy with verse numbers (⌘C)")
                    : t("Copy without verse numbers (⌘C)")
                  : t("Copy, with where it's from (⌘C)"),
              ),
              it,
              <>
                {t("Copy")}
                {keyHint(shortcut("⌘C"))}
              </>,
            );
            if (!verse) return copy;
            // Whether verses are copied with their numbers: a setting, turned on and off here.
            return [
              copy,
              <button
                key="nums"
                type="button"
                className="tb"
                aria-pressed={settings.copyNumbers}
                title={t("Include verse numbers when copying")}
                onClick={() => app.set({ copyNumbers: !settings.copyNumbers })}
                style={{
                  padding: "0 7px",
                  opacity: settings.copyNumbers ? 1 : 0.5,
                  textDecoration: settings.copyNumbers ? undefined : "line-through",
                }}
              >
                #
              </button>,
            ];
          }
        }
      })}
    </div>
  );
}
