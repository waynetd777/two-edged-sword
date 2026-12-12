// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// ☰ › Help: the phone's guide (mobile/docs/guide.md), built in, a folding section per `##`. Parts
// marked <!-- ios --> … <!-- /ios --> or <!-- android --> … <!-- /android --> show on that platform only. The
// Markdown is made HTML as the desktop's help makes its guides' (src/helpMd.ts).

import { useEffect, useState } from "react";
import { scene } from "./api";
import { escHtml as esc } from "../../src/dom";
import { forPlatform, mdHtml } from "../../src/helpMd";
import { ANDROID } from "./platform";
import GUIDE from "../docs/guide.md?raw";

/** Bold and `code`. */
const inline = (t: string) =>
  esc(t)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

const toHtml = (md: string) => mdHtml(md, inline);

const md = forPlatform(GUIDE, [ANDROID ? "ios" : "android"], ["ios", "android"]);
const parts = md.split(/^## /m);
const INTRO = toHtml(parts[0].replace(/^# .*\n/, ""));
const SECTIONS = parts.slice(1).map((p) => {
  const nl = p.indexOf("\n");
  return { title: p.slice(0, nl).trim(), html: toHtml(p.slice(nl + 1)) };
});

export function Help() {
  const [open, setOpen] = useState<string | null>(null);
  // Debug: help=<section title> opens that section.
  useEffect(() => {
    scene.then((sc) => {
      const h = sc.find((x) => x.startsWith("help="));
      if (h) setOpen(decodeURIComponent(h.slice(5)));
    });
  }, []);
  return (
    <div className="help">
      <div className="prose" dangerouslySetInnerHTML={{ __html: INTRO }} />
      <div className="card flush">
        {SECTIONS.map((s) => (
          <details
            key={s.title}
            open={open === s.title}
            onToggle={(e) => (e.currentTarget.open ? setOpen(s.title) : open === s.title && setOpen(null))}
          >
            <summary className="row">
              <span className="grow">{s.title}</span>
            </summary>
            <div className="prose" dangerouslySetInnerHTML={{ __html: s.html }} />
          </details>
        ))}
      </div>
    </div>
  );
}
