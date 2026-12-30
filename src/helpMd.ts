// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The guides' Markdown as HTML, for the help of both apps: the desktop's help drawer (guides.ts) and the
// phone's Help screen (mobile/src/Help.tsx). Each gives its own `inline`, as their links differ.

/** A guide with only this platform's parts. A part for one platform is between `<!-- mac -->` and
 *  `<!-- /mac -->` (or windows, ios, android; `github` for words only GitHub shows): those named in `hide`
 *  are taken out, and the marks of the rest (`tags` names them all) are dropped. A mark or a hidden part
 *  with lines to itself takes its lines with it, so a list with one in the middle stays one list. */
export function forPlatform(md: string, hide: string[], tags: string[]): string {
  // Alone on its lines: the line goes too. Within a line: only the mark or part goes.
  const drop = (_: string, after: string | undefined, at: number, all: string) =>
    after !== undefined && (at === 0 || all[at - 1] === "\n") ? "" : (after ?? "");
  for (const t of hide) md = md.replace(new RegExp(`<!-- ${t} -->[\\s\\S]*?<!-- /${t} -->([ \\t]*\\n)?`, "g"), drop);
  return md.replace(new RegExp(`<!-- /?(?:${tags.join("|")}) -->([ \\t]*\\n)?`, "g"), drop).replace(/\n{3,}/g, "\n\n");
}

const cells = (row: string) =>
  row
    .trim()
    .replace(/^\||(?<!\\)\|$/g, "")
    // An escaped pipe (`irm … \| iex`) is part of the cell, as on GitHub.
    .split(/(?<!\\)\|/)
    .map((c) => c.trim().replace(/\\\|/g, "|"));

/** A guide's Markdown as HTML: paragraphs, `###` headings, lists (bulleted and numbered), tables and
 *  quotes. `inline` makes the HTML of a run of text (bold, code, links), escaping it; `heading` is true
 *  for a `###`. */
export function mdHtml(md: string, inline: (text: string, heading: boolean) => string): string {
  const out: string[] = [];
  const lines = md.split("\n");
  let i = 0;
  const isList = (l: string) => /^\s*([-*]|\d+\.)\s/.test(l);
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) {
      i++;
    } else if (/^### /.test(l)) {
      out.push(`<h4>${inline(l.slice(4), true)}</h4>`);
      i++;
    } else if (/^\s*\|/.test(l)) {
      // It may be set in, under a list item.
      const rows: string[] = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(lines[i++].trim());
      const body = rows.slice(1).filter((r) => !/^\|[\s|:-]+\|?$/.test(r));
      out.push(
        `<table><thead><tr>${cells(rows[0])
          .map((c) => `<th>${inline(c, false)}</th>`)
          .join("")}</tr></thead><tbody>${body
          .map(
            (r) =>
              `<tr>${cells(r)
                .map((c) => `<td>${inline(c, false)}</td>`)
                .join("")}</tr>`,
          )
          .join("")}</tbody></table>`,
      );
    } else if (isList(l)) {
      const ordered = /^\s*(\d+)\./.exec(l);
      const items: string[] = [];
      while (i < lines.length && lines[i].trim() && (isList(lines[i]) || /^\s+\S/.test(lines[i]))) {
        if (isList(lines[i])) items.push(lines[i].replace(/^\s*([-*]|\d+\.)\s+/, ""));
        else items[items.length - 1] += ` ${lines[i].trim()}`;
        i++;
      }
      const tag = ordered ? "ol" : "ul";
      // A list that goes on after a table keeps its numbers.
      const start = ordered && ordered[1] !== "1" ? ` start="${ordered[1]}"` : "";
      out.push(`<${tag}${start}>${items.map((x) => `<li>${inline(x, false)}</li>`).join("")}</${tag}>`);
    } else if (l.startsWith(">")) {
      const q: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) q.push(lines[i++].replace(/^>\s?/, ""));
      out.push(`<blockquote>${inline(q.join(" "), false)}</blockquote>`);
    } else {
      const p: string[] = [];
      while (i < lines.length && lines[i].trim() && !/^(### |\s*\||>)/.test(lines[i]) && !isList(lines[i])) p.push(lines[i++].trim());
      // Raw HTML left in a guide (a stray tag) shows as text rather than being run.
      out.push(`<p>${inline(p.join(" "), false)}</p>`);
    }
  }
  return out.join("");
}
