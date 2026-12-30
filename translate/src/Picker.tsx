// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// A dropdown with a box to find in it, for the languages and the screens: more than fifty of each.

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

export interface Option {
  id: string;
  name: string;
  /** Beside the name, dimmer: a language's own name for itself. */
  also?: string;
  group?: string;
}

// Accents don't matter in what's typed to find one.
const bare = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function Picker({
  label,
  tip,
  find,
  options,
  value,
  onChange,
}: {
  label: string;
  tip: string;
  /** What the box to type in says. */
  find: string;
  options: Option[];
  value: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [at, setAt] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const now = options.find((o) => o.id === value);
  const words = bare(typed).split(/\s+/).filter(Boolean);
  const shown = options.filter((o) => {
    const s = bare(`${o.name} ${o.also ?? ""} ${o.group ?? ""}`);
    return words.every((w) => s.includes(w));
  });

  const start = () => {
    setTyped("");
    setAt(Math.max(0, options.indexOf(now!)));
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };
  const choose = (o: Option | undefined) => {
    if (!o) return;
    close();
    if (o.id !== value) onChange(o.id);
  };
  // The one chosen is in the middle as it opens; after that the list moves only as far as it must.
  useLayoutEffect(() => {
    if (open) list.current?.querySelector(".at")?.scrollIntoView({ block: "center" });
  }, [open]);
  useEffect(() => {
    if (open) list.current?.querySelector(".at")?.scrollIntoView({ block: "nearest" });
  }, [at, typed, open]);

  return (
    <div className="picker">
      <span id={`${id}l`}>{label}</span>
      <button
        ref={button}
        id={`${id}b`}
        className="picked"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${id}l ${id}b`}
        data-tip={open ? undefined : tip}
        onClick={start}
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          e.preventDefault();
          start();
        }}
      >
        <span className="name">{now?.name}</span>
        <Chevron />
      </button>
      {open && (
        <>
          {/* Over the whole page, as a click in the app's windows isn't heard here. */}
          <div className="behind" onMouseDown={close} />
          <div className="menu">
            <input
              autoFocus
              type="text"
              role="combobox"
              aria-expanded
              aria-controls={`${id}m`}
              aria-activedescendant={shown[at] && `${id}-${shown[at].id}`}
              aria-label={find}
              placeholder={find}
              spellCheck={false}
              value={typed}
              onChange={(e) => {
                setTyped(e.target.value);
                setAt(0);
              }}
              onBlur={() => setOpen(false)}
              onKeyDown={(e) => {
                const last = shown.length - 1;
                const to = {
                  ArrowDown: at >= last ? 0 : at + 1,
                  ArrowUp: at <= 0 ? last : at - 1,
                  PageDown: Math.min(last, at + 8),
                  PageUp: Math.max(0, at - 8),
                }[e.key];
                if (to !== undefined) setAt(Math.max(0, to));
                else if (e.key === "Enter") choose(shown[at]);
                else if (e.key === "Escape") close();
                else return;
                e.preventDefault();
                e.stopPropagation();
              }}
            />
            {/* Keeps the typing in the box while the list is clicked or scrolled. */}
            <div
              className="options"
              role="listbox"
              id={`${id}m`}
              aria-labelledby={`${id}l`}
              ref={list}
              onMouseDown={(e) => e.preventDefault()}
            >
              {shown.map((o, i) => (
                <div key={o.id} role="presentation">
                  {o.group && o.group !== shown[i - 1]?.group && (
                    <div className="group" role="presentation">
                      {o.group}
                    </div>
                  )}
                  <div
                    id={`${id}-${o.id}`}
                    role="option"
                    aria-selected={o.id === value}
                    className={`option ${i === at ? "at" : ""}`}
                    onMouseMove={() => setAt(i)}
                    onClick={() => choose(o)}
                  >
                    <svg className="tick" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                      {o.id === value && <path d="M5 13l4.5 4.5L19 7" />}
                    </svg>
                    <span className="name">{o.name}</span>
                    {o.also && o.also !== o.name && (
                      <span className="also" lang={o.id}>
                        {o.also}
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {!shown.length && <p className="none">Nothing matches “{typed}”.</p>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

const Chevron = () => (
  <svg className="chevron" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
    <path d="M6 9.5l6 6 6-6" />
  </svg>
);
