// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Find and replace in the journal editor (⌘F, ⌥⌘F). Matches are CSS highlights, like spelling's
// underlines, so the editor's contents are only touched by a replace, which goes through
// insertText so ⌘Z undoes it.

import { RefObject, useEffect, useRef, useState } from "react";
import { t } from "./i18n";
import { Icon } from "./icons";
import { ClearButton } from "./ui";
import { BLOCKS, paintHighlight, textRange } from "./dom";
import { cmdKey, shortcut } from "./keys";

const BLOCK = `${BLOCKS}, cite`;

/** Every match of `q` in `root`, in order. A match can run across bold or a link, not across lines. */
function matches(root: HTMLElement, q: string, caseSensitive: boolean): Range[] {
  if (!q) return [];
  const nodes: Text[] = [],
    starts: number[] = [];
  let text = "",
    block: Element | null = null;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) {
    const b = n.parentElement?.closest(BLOCK) ?? null;
    if (nodes.length && b !== block) text += "\0"; // a line break a match can't cross
    block = b;
    nodes.push(n);
    starts.push(text.length);
    text += n.data;
  }
  const hay = caseSensitive ? text : text.toLowerCase(),
    needle = caseSensitive ? q : q.toLowerCase();
  const out: Range[] = [];
  for (let i = hay.indexOf(needle); i >= 0; i = hay.indexOf(needle, i + needle.length)) {
    const r = textRange(nodes, starts, i, needle.length);
    if (r) out.push(r);
  }
  return out;
}

/** Find and replace for the editor `ed`; `onEdit` saves after a replace. */
export function useFind(ed: RefObject<HTMLDivElement | null>, onEdit: () => void) {
  const [open, setOpen] = useState<false | "find" | "replace">(false);
  const [q, setQ] = useState("");
  const [rep, setRep] = useState("");
  const [caseSensitive, setCase] = useState(false);
  const [found, setFound] = useState<Range[]>([]);
  const [cur, setCur] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const repInput = useRef<HTMLInputElement>(null);

  const paint = (rs: Range[], i: number) => {
    paintHighlight(
      "find",
      rs.filter((_, k) => k !== i),
    );
    paintHighlight("find-current", rs[i] ? [rs[i]] : []);
  };
  const show = (r: Range | undefined) => {
    const el = r?.startContainer.parentElement;
    el?.scrollIntoView({ block: "nearest" });
  };

  /** Finds again (after typing in the entry, or a new query), keeping near the current match. */
  const refresh = (keep = true, query = q, cs = caseSensitive) => {
    if (!ed.current || !open) return;
    const rs = matches(ed.current, query, cs);
    const was = keep ? found[cur] : undefined;
    let i = 0;
    if (was) {
      const k = rs.findIndex((r) => r.compareBoundaryPoints(Range.START_TO_START, was) >= 0);
      i = k < 0 ? 0 : k;
    }
    setFound(rs);
    setCur(i);
    paint(rs, i);
    if (!keep) show(rs[i]);
  };
  const step = (d: 1 | -1) => {
    if (!found.length) return;
    const i = (cur + d + found.length) % found.length;
    setCur(i);
    paint(found, i);
    show(found[i]);
  };

  const replaceOne = () => {
    const r = found[cur];
    if (!r || !ed.current) return;
    const sel = window.getSelection();
    ed.current.focus();
    sel?.removeAllRanges();
    sel?.addRange(r);
    document.execCommand("insertText", false, rep);
    onEdit();
    // The next match is the one now at this position.
    const rs = matches(ed.current, q, caseSensitive);
    const end = sel?.rangeCount ? sel.getRangeAt(0) : null;
    let i = end ? rs.findIndex((x) => x.compareBoundaryPoints(Range.START_TO_END, end) >= 0) : 0;
    if (i < 0) i = 0;
    setFound(rs);
    setCur(i);
    paint(rs, i);
    show(rs[i]);
    repInput.current?.focus();
  };
  const replaceAll = () => {
    if (!found.length || !ed.current) return;
    const sel = window.getSelection();
    ed.current.focus();
    // Last to first, so each range is still where it was found.
    for (const r of [...found].reverse()) {
      sel?.removeAllRanges();
      sel?.addRange(r);
      document.execCommand("insertText", false, rep);
    }
    onEdit();
    setFound([]);
    setCur(0);
    paint([], 0);
  };

  const start = (mode: "find" | "replace") => {
    // What's selected in the entry is what's looked for.
    const s = window.getSelection();
    const picked = s && !s.isCollapsed && ed.current?.contains(s.anchorNode) ? s.toString() : "";
    if (picked && !picked.includes("\n")) setQ(picked);
    setOpen(mode);
    window.setTimeout(() => {
      input.current?.focus();
      input.current?.select();
    }, 0);
  };
  const close = () => {
    setOpen(false);
    paint([], 0);
    ed.current?.focus();
  };

  useEffect(() => {
    refresh(false);
  }, [open, q, caseSensitive]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!cmdKey(e)) return;
      if (e.key === "f" || e.key === "ƒ") {
        e.preventDefault();
        start(e.altKey ? "replace" : "find");
      } else if (e.key === "g" && open) {
        e.preventDefault();
        step(e.shiftKey ? -1 : 1);
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  useEffect(() => () => paint([], 0), []);

  const bar = open && (
    <div
      role="search"
      aria-label={t("Find in entry")}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 6,
        padding: "8px 20px",
        borderBottom: "1px solid var(--border)",
        background: "var(--panel2)",
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          close();
        }
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <label className="field" style={{ flex: 1, maxWidth: 360 }}>
          <Icon name="search" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("Find")}
            aria-label={t("Find")}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                step(e.shiftKey ? -1 : 1);
              }
            }}
          />
          <ClearButton show={!!q} onClear={() => setQ("")} />
        </label>
        <span className="n" style={{ minWidth: 64 }}>
          {q ? (found.length ? t("{cur} of {total}", { cur: cur + 1, total: found.length }) : t("No matches")) : ""}
        </span>
        <button
          className="ibtn"
          type="button"
          aria-label={t("Previous match")}
          title={shortcut(t("Previous ⇧⌘G"))}
          disabled={!found.length}
          onClick={() => step(-1)}
        >
          <Icon name="up" />
        </button>
        <button
          className="ibtn"
          type="button"
          aria-label={t("Next match")}
          title={shortcut(t("Next ⌘G"))}
          disabled={!found.length}
          onClick={() => step(1)}
        >
          <Icon name="down" />
        </button>
        <button
          className={`btn small ${caseSensitive ? "on" : ""}`}
          type="button"
          aria-pressed={caseSensitive}
          title={t("Match case")}
          onClick={() => setCase(!caseSensitive)}
        >
          Aa
        </button>
        {open === "find" && (
          <button className="btn small" type="button" style={{ border: 0 }} onClick={() => setOpen("replace")}>
            {t("Replace…")}
          </button>
        )}
        <button
          className="ibtn"
          type="button"
          aria-label={t("Close find")}
          title={t("Close (Esc)")}
          style={{ marginInlineStart: "auto" }}
          onClick={close}
        >
          <Icon name="x" />
        </button>
      </div>
      {open === "replace" && (
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <label className="field" style={{ flex: 1, maxWidth: 360 }}>
            <Icon name="refresh" />
            <input
              ref={repInput}
              value={rep}
              onChange={(e) => setRep(e.target.value)}
              placeholder={t("Replace with")}
              aria-label={t("Replace with")}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  replaceOne();
                }
              }}
            />
          </label>
          <button className="btn small" type="button" disabled={!found.length} onClick={replaceOne}>
            {t("Replace")}
          </button>
          <button className="btn small" type="button" disabled={!found.length} onClick={replaceAll}>
            {t("Replace all")}
          </button>
        </div>
      )}
    </div>
  );

  return { bar, refresh: () => refresh(true), start };
}
