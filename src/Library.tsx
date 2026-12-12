// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { useState } from "react";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import { isMapBook, ModuleInfo } from "./api";
import { Cover, JUSTIFIED, licenceOf, SOURCE, splitCover } from "./About";
import { htmlText, renderHtml } from "./esword";
import { Icon } from "./icons";
import { pn, t } from "./i18n";
import { BibleSelect, Topbar } from "./Shell";
import { useApp } from "./state";
import { orderModules } from "./StudyPane";
import { ClearButton, fmtSize, Popover, Seg, Switch } from "./ui";

import { FILES_APP, isMac } from "./keys";

const total = (ms: ModuleInfo[]) => fmtSize(ms.reduce((t, m) => t + (m.size ?? 0), 0));

/** Whether a module matches the library filter: every word typed is in its title, abbreviation or file name. */
const matches = (m: ModuleInfo, q: string) => {
  const t = `${m.title} ${m.abbrev} ${m.id}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => t.includes(w));
};

/** A module name's tooltip: its title, then the start of its description when that says more. */
function blurb(m: ModuleInfo) {
  let t = htmlText(m.info);
  if (t.toLowerCase().startsWith(m.title.toLowerCase())) t = t.slice(m.title.length).replace(/^[\s.,:;–—-]+/, "");
  if (!t) return m.title;
  if (t.length > 160) t = t.slice(0, 160).replace(/\s+\S*$/, "") + "…";
  return `${m.title}: ${t}`;
}

type ShowInfo = (m: ModuleInfo, rect: DOMRect) => void;

/** "12 from your modules folder, 140 from e-Sword X and 4 built in." */
const fromSources = (ms: ModuleInfo[]) => {
  const parts = (["app", "esword", "bundled"] as const)
    .map((s) => [s, ms.filter((m) => m.source === s).length] as const)
    .filter(([, k]) => k)
    .map(([s, k]) => (s === "bundled" ? `${k} ${t(SOURCE[s])}` : `${k} from ${t(SOURCE[s])}`));
  return parts.length ? `${parts.length > 1 ? parts.slice(0, -1).join(", ") + " and " + parts[parts.length - 1] : parts[0]}.` : "";
};

/** The ⓘ beside a module: its e-Sword description in a popover. */
const InfoButton = ({ m, onInfo }: { m: ModuleInfo; onInfo: ShowInfo }) => (
  <button
    className="ibtn"
    type="button"
    aria-label={t("About {title}", { title: m.title })}
    title={t("About")}
    style={{ width: 22, height: 22, flexShrink: 0 }}
    onClick={(e) => onInfo(m, e.currentTarget.getBoundingClientRect())}
  >
    <Icon name="info" size={13} />
  </button>
);

// While filtering, only the matches are listed, keeping their place numbers, and they can't be moved.
function Ordered({
  kind,
  title,
  orderKey,
  q,
  onInfo,
}: {
  kind: ModuleInfo["kind"];
  title: string;
  orderKey: "commentaryOrder" | "dictionaryOrder";
  q: string;
  onInfo: ShowInfo;
}) {
  const app = useApp();
  const ms = orderModules(
    (app.lib?.modules ?? []).filter((m) => m.kind === kind && !app.xrefs.includes(m.id)),
    app.settings[orderKey],
  );
  const move = (i: number, d: number) => {
    const ids = ms.map((m) => m.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    app.set({ [orderKey]: ids } as never);
  };
  const shown = ms.map((m, i) => ({ m, i })).filter(({ m }) => !q || matches(m, q));
  if (q && !shown.length) return null;
  return (
    <div
      className="card"
      data-help={kind === "commentary" ? "commentaries" : "dictionaries"}
      style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 4 }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", paddingBottom: 4 }}>
        <span className="label">{title}</span>
        <span className="n">
          {q ? t("{n} of {total}", { n: shown.length, total: ms.length }) : ms.length} · {total(ms)}
        </span>
      </div>
      {shown.map(({ m, i }) => (
        <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12.5, minHeight: 26 }}>
          <span className="n" style={{ width: 22, flexShrink: 0 }}>
            {i + 1}
          </span>
          <span style={{ flexGrow: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={blurb(m)}>
            {m.title}
          </span>
          <InfoButton m={m} onInfo={onInfo} />
          {!q && (
            <>
              <button
                className="ibtn"
                type="button"
                aria-label={t("Move {title} up", { title: m.title })}
                style={{ width: 22, height: 22 }}
                disabled={i === 0}
                onClick={() => move(i, -1)}
              >
                <Icon name="up" size={13} />
              </button>
              <button
                className="ibtn"
                type="button"
                aria-label={t("Move {title} down", { title: m.title })}
                style={{ width: 22, height: 22 }}
                disabled={i === ms.length - 1}
                onClick={() => move(i, 1)}
              >
                <Icon name="down" size={13} />
              </button>
            </>
          )}
        </div>
      ))}
      <div className="hint" style={{ paddingTop: 4 }}>
        {t("The order they appear in the study pane.")}
      </div>
    </div>
  );
}

/** A tractate of the Talmud (tools/sefaria builds them as "Talmud: Berakhot"). */
/** A fieldset's own box taken away: it's there only to disable its buttons together. */
const unboxed = { border: 0, padding: 0, margin: 0, minWidth: 0 } as const;
const isTalmud = (m: ModuleInfo) => m.kind === "reference" && m.title.startsWith("Talmud:");

export function LibraryScreen() {
  const app = useApp();
  const [q, setQ] = useState("");
  const bibles = app.bibles.filter((b) => !q || matches(b, q));
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<{ m: ModuleInfo; rect: DOMRect } | null>(null);
  const [copyInfo, setCopyInfo] = useState<{ m: ModuleInfo; rect: DOMRect } | null>(null);
  const ms = app.lib?.modules ?? [];
  const n = (k: ModuleInfo["kind"]) => ms.filter((m) => m.kind === k).length;
  const nBible = n("bible");
  const nComm = n("commentary");
  const nDict = n("dictionary");
  const nLex = n("lexicon");
  const nRef = ms.filter((m) => m.kind === "reference" && !isMapBook(m) && !isTalmud(m)).length;
  const nMap = ms.filter(isMapBook).length;
  const nTalmud = ms.filter(isTalmud).length;
  const nDevo = n("devotional");
  // The cards after the dictionaries, study helps before books to read: maps, reference books and the Talmud apart, though all are reference books.
  const groups: { key: string; label: string; of: (m: ModuleInfo) => boolean }[] = [
    { key: "lexicon", label: t("Lexicons"), of: (m) => m.kind === "lexicon" },
    { key: "maps", label: t("Maps and timelines"), of: isMapBook },
    { key: "reference", label: t("Reference books"), of: (m) => m.kind === "reference" && !isMapBook(m) && !isTalmud(m) },
    { key: "devotional", label: t("Devotionals"), of: (m) => m.kind === "devotional" },
    { key: "talmud", label: t("Talmud"), of: isTalmud },
  ];
  const hidden = app.settings.hiddenBibles;
  const showInfo: ShowInfo = (m, rect) => setInfo({ m, rect });
  // A rescan that fails says why, and the buttons come back.
  const rescan = async (esword?: boolean, eswordCopies?: string[]) => {
    setBusy(true);
    try {
      await app.rescan(esword, eswordCopies);
      return true;
    } catch (e) {
      app.toast(t("Couldn't rescan the library: {error}", { error: String(e) }));
      return false;
    } finally {
      setBusy(false);
    }
  };
  const none = !!q && !ms.some((m) => !app.xrefs.includes(m.id) && matches(m, q));
  // Modules the app has and e-Sword X has too: the user picks the copy read, the app's unless they choose e-Sword's.
  const both = ms.filter((m) => m.copies.includes("esword") && m.copies.length > 1 && (!q || matches(m, q)));
  const copyKey = (m: ModuleInfo) => `${m.kind}:${m.id}`;
  const choose = (m: ModuleInfo, esword: boolean) => {
    const list = app.settings.eswordCopies.filter((k) => k !== copyKey(m)).concat(esword ? [copyKey(m)] : []);
    app.set({ eswordCopies: list });
    rescan(undefined, list);
  };
  return (
    <div className="main">
      <Topbar>
        <label className="field" style={{ marginInlineStart: 16, flexGrow: 1, maxWidth: 420 }}>
          <Icon name="search" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && q) {
                e.preventDefault();
                e.stopPropagation();
                setQ("");
              }
            }}
            placeholder={t("Find a Bible, commentary or book in the library")}
            aria-label={t("Find in library")}
          />
          <ClearButton show={!!q} onClear={() => setQ("")} />
        </label>
      </Topbar>
      <div className="scroll" style={{ flexGrow: 1, padding: "20px 28px 60px", display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 14, flexWrap: "wrap" }}>
          <h1 style={{ margin: 0, font: "500 30px/1 var(--display)" }}>{t("Library")}</h1>
          <span style={{ color: "var(--muted)" }}>
            {pn(ms.length, "{n} module", "{n} modules")}, {total(ms)} ·{" "}
            {(
              [
                [nBible, pn(nBible, "{n} Bible", "{n} Bibles")],
                [nComm, pn(nComm, "{n} commentary", "{n} commentaries")],
                [nDict, pn(nDict, "{n} dictionary", "{n} dictionaries")],
                [nLex, pn(nLex, "{n} lexicon", "{n} lexicons")],
                [nRef, pn(nRef, "{n} reference book", "{n} reference books")],
                [nMap, pn(nMap, "{n} map book", "{n} map books")],
                [nTalmud, pn(nTalmud, "{n} Talmud tractate", "{n} Talmud tractates")],
                [nDevo, pn(nDevo, "{n} devotional", "{n} devotionals")],
              ] as const
            )
              // Only the kinds there are, each counted in the singular or plural it needs.
              .filter(([c]) => c > 0)
              .map(([, label]) => label)
              .join(", ")}
          </span>
        </div>
        <div className="card" style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: 14 }}>
          <Icon name="check" size={22} style={{ color: "var(--good)" }} />
          <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", gap: 2 }}>
            <b>{t("Reading {bibles} Bibles and {books} books", { bibles: nBible, books: ms.length - nBible })}</b>
            <span className="hint" style={{ fontSize: 12.5 }}>
              {fromSources(ms)}{" "}
              {isMac
                ? t("Read-only: nothing is copied or changed. Modules added to your folder or in e-Sword appear after a rescan.")
                : t("Read-only: nothing is copied or changed. Modules added to your folder appear after a rescan.")}
            </span>
          </div>
          {/* Not while a rescan is under way: it would start another, which could finish first. */}
          <fieldset disabled={busy} style={{ ...unboxed, whiteSpace: "nowrap", flexShrink: 0, opacity: busy ? 0.5 : 1 }}>
            {/* e-Sword for Windows' modules are encrypted: there is no e-Sword X library to read there. */}
            {isMac && (
              <Switch
                on={app.settings.readEsword}
                onChange={(v) => {
                  if (busy) return;
                  app.set({ readEsword: v });
                  rescan(v);
                }}
              >
                {t("Read e-Sword X")}
              </Switch>
            )}
          </fieldset>
          <button
            className="btn"
            type="button"
            onClick={() => {
              const d = app.lib?.dirs.find((x) => x.source === "app");
              if (d) revealItemInDir(d.path).catch((e) => app.toast(String(e)));
            }}
          >
            <Icon name="finder" />
            {t("Show in {app}", { app: FILES_APP })}
          </button>
          <button
            className="btn"
            type="button"
            disabled={busy}
            onClick={async () => {
              if (await rescan()) app.toast(t("Library rescanned"));
            }}
          >
            <Icon name="refresh" />
            {busy ? t("Rescanning…") : t("Rescan")}
          </button>
        </div>
        {both.length > 0 && (
          <div className="card" data-help="copies" style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ display: "flex", justifyContent: "space-between", paddingBottom: 4 }}>
              <span className="label">{t("In e-Sword X too")}</span>
              <span className="n">
                {both.length} · {t("{n} read from e-Sword X", { n: both.filter((m) => m.source === "esword").length })}
              </span>
            </div>
            <div className="hint" style={{ fontSize: 12.5, paddingBottom: 6 }}>
              {t("Two-edged Sword has its own copy of these, and e-Sword X has one. Choose which is read.")}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(440px, 1fr))", gap: "4px 28px" }}>
              {both.map((m) => (
                <div key={copyKey(m)} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12.5, minHeight: 30 }}>
                  <span
                    style={{ flex: "1 1 auto", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                    title={blurb(m)}
                  >
                    {m.title}
                  </span>
                  <fieldset disabled={busy} style={{ ...unboxed, flexShrink: 0, whiteSpace: "nowrap", opacity: busy ? 0.5 : 1 }}>
                    <Seg
                      value={m.source === "esword" ? "esword" : "tes"}
                      options={[
                        ["tes", "Two-edged Sword"],
                        ["esword", "e-Sword X"],
                      ]}
                      onChange={(v) => v !== (m.source === "esword" ? "esword" : "tes") && !busy && choose(m, v === "esword")}
                    />
                  </fieldset>
                  <button
                    className="ibtn"
                    type="button"
                    aria-label={t("About the two copies of {title}", { title: m.title })}
                    title={t("About the two copies")}
                    style={{ width: 22, height: 22, flexShrink: 0 }}
                    onClick={(e) => setCopyInfo({ m, rect: e.currentTarget.getBoundingClientRect() })}
                  >
                    <Icon name="info" size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
        {!q && (
          <div className="card" style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: 14 }}>
            <Icon name="map" size={22} style={{ color: "var(--accent)" }} />
            <div style={{ flexGrow: 1, display: "flex", flexDirection: "column", gap: 2 }}>
              <b>{t("Where the King James Version came from")}</b>
              <span className="hint" style={{ fontSize: 12.5 }}>
                {t("The manuscript traditions and printed editions the translators worked from, and which of them are in your library.")}
              </span>
            </div>
            <button className="btn" type="button" aria-label={t("Show where the KJV came from")} onClick={() => app.go("history")}>
              {t("Show")}
            </button>
          </div>
        )}
        {none && <div className="empty">{t("Nothing in the library matches “{q}”.", { q })}</div>}
        {bibles.length > 0 && (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div className="label">{t("Bibles")}</div>
              <span className="n">
                {q ? t("{n} of {total}", { n: bibles.length, total: nBible }) : nBible} · {total(app.bibles)}
              </span>
              <span className="n" style={{ marginInlineStart: "auto" }}>
                {t("Default")}
              </span>
              <BibleSelect all value={app.defaultBible} onChange={app.setDefaultBible} />
            </div>
            <table
              style={{
                borderCollapse: "separate",
                borderSpacing: 0,
                width: "100%",
                background: "var(--panel)",
                border: "1px solid var(--border)",
                borderRadius: 10,
                overflow: "hidden",
              }}
            >
              <thead>
                <tr>
                  {[t("Translation"), t("Abbrev."), t("Features"), t("Licence"), t("In picker")].map((h, i) => (
                    <th
                      key={h}
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        letterSpacing: "0.04em",
                        textTransform: "uppercase",
                        color: "var(--muted)",
                        textAlign: i === 4 ? "right" : "left",
                        background: "var(--panel2)",
                        padding: "8px 14px",
                        borderBottom: "1px solid var(--border)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bibles.map((b) => {
                  const terms = licenceOf(b);
                  const lic = terms !== "Public domain" && terms !== "Open licence";
                  return (
                    <tr key={b.id}>
                      <td style={{ padding: "8px 14px", borderBottom: "1px solid var(--border)" }}>
                        <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span title={blurb(b)}>{b.title}</span>
                          <InfoButton m={b} onInfo={showInfo} />
                        </span>
                      </td>
                      <td style={{ padding: "8px 14px", borderBottom: "1px solid var(--border)", whiteSpace: "nowrap" }}>{b.abbrev}</td>
                      <td style={{ padding: "8px 14px", borderBottom: "1px solid var(--border)", color: "var(--muted)" }}>
                        {b.features.join(", ")}
                      </td>
                      <td style={{ padding: "8px 14px", borderBottom: "1px solid var(--border)", whiteSpace: "nowrap" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            height: 20,
                            padding: "0 8px",
                            borderRadius: 999,
                            fontSize: 11.5,
                            fontWeight: 500,
                            background: lic ? "var(--pubg)" : "var(--pdbg)",
                            color: lic ? "var(--pufg)" : "var(--pdfg)",
                          }}
                        >
                          {t(terms)}
                        </span>
                      </td>
                      <td style={{ padding: "8px 14px", borderBottom: "1px solid var(--border)", textAlign: "end" }}>
                        <Switch
                          on={!hidden.includes(b.id)}
                          onChange={(on) => app.set({ hiddenBibles: on ? hidden.filter((x) => x !== b.id) : [...hidden, b.id] })}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
          <Ordered kind="commentary" title={t("Commentaries")} orderKey="commentaryOrder" q={q} onInfo={showInfo} />
          {app.xrefs.length > 0 && !q && (
            <div className="card" style={{ padding: "14px 16px" }}>
              <span style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="label">{t("Cross-references")}</span>
                <span className="n">{total(ms.filter((m) => app.xrefs.includes(m.id) && m.kind === "commentary"))}</span>
              </span>
              {app.xrefs.map((id) => {
                const t = app.mod("commentary", id);
                return (
                  t && (
                    <div key={id} style={{ fontSize: 12.5, marginTop: 6, display: "flex", alignItems: "center", gap: 4 }}>
                      <span style={{ flexGrow: 1 }} title={blurb(t)}>
                        {t.title}
                      </span>
                      <InfoButton m={t} onInfo={showInfo} />
                    </div>
                  )
                );
              })}
              <div className="hint" style={{ marginTop: 4 }}>
                {t("Shown under the commentary, a pill for each.")}
              </div>
            </div>
          )}
          <Ordered kind="dictionary" title={t("Dictionaries")} orderKey="dictionaryOrder" q={q} onInfo={showInfo} />
          {groups
            .filter((g) => ms.some((m) => g.of(m) && (!q || matches(m, q))))
            .map((g) => (
              <div key={g.key} className="card" style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ display: "flex", justifyContent: "space-between", paddingBottom: 4 }}>
                  <span className="label">{g.label}</span>
                  <span className="n">
                    {q
                      ? t("{n} of {total}", { n: ms.filter((m) => g.of(m) && matches(m, q)).length, total: ms.filter(g.of).length })
                      : ms.filter(g.of).length}{" "}
                    · {total(ms.filter(g.of))}
                  </span>
                </div>
                {ms
                  .filter((m) => g.of(m) && (!q || matches(m, q)))
                  .map((m) => (
                    <div key={m.id} style={{ fontSize: 12.5, minHeight: 24, display: "flex", alignItems: "center", gap: 4 }}>
                      <span style={{ flexGrow: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={blurb(m)}>
                        {m.title}
                      </span>
                      <InfoButton m={m} onInfo={showInfo} />
                    </div>
                  ))}
              </div>
            ))}
        </div>
      </div>
      {copyInfo && (
        <Popover anchor={copyInfo.rect} onClose={() => setCopyInfo(null)} width={360}>
          <div
            className="hint"
            style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 8, fontSize: 12.5, lineHeight: 1.5 }}
          >
            <b style={{ color: "var(--text)", fontSize: 13.5 }}>{copyInfo.m.title}</b>
            <span>
              {t(
                "There are two copies of this: {which}, and one in e-Sword X’s library. The one chosen here is the one read everywhere: in the reader, the study pane, Search and Ask.",
                {
                  which: copyInfo.m.copies.includes("bundled")
                    ? t("the one built into Two-edged Sword")
                    : t("Two-edged Sword's, in your modules folder"),
                },
              )}
            </span>
            <span>
              <b style={{ color: "var(--text)" }}>Two-edged Sword</b> {t("is the default.")}
              {copyInfo.m.copies.includes("bundled") ? ` ${t("It’s the app’s own edition, kept up to date with the app.")}` : ""}
            </span>
            <span>
              <b style={{ color: "var(--text)" }}>e-Sword X</b>{" "}
              {t("reads e-Sword’s copy instead, as e-Sword has it: its text, notes and title may differ.")}
            </span>
            <span>{t("Nothing is copied or changed either way.")}</span>
          </div>
        </Popover>
      )}
      {info && (
        <Popover anchor={info.rect} onClose={() => setInfo(null)} width={420}>
          <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <b style={{ font: "500 20px var(--display)", flexGrow: 1 }}>{info.m.title}</b>
              {(info.m.kind === "reference" || info.m.kind === "devotional") && (
                <button
                  className="btn small"
                  type="button"
                  onClick={() => {
                    setInfo(null);
                    app.openDoc(info.m.id, undefined, info.m.kind as "reference" | "devotional");
                  }}
                >
                  <Icon name="read" size={13} />
                  {t("Read")}
                </button>
              )}
              {info.m.kind === "bible" && (
                <button
                  className="btn small"
                  type="button"
                  onClick={() => {
                    setInfo(null);
                    app.set({ bible: info.m.id });
                    app.open(app.loc, "read");
                  }}
                >
                  <Icon name="read" size={13} />
                  {t("Read")}
                </button>
              )}
            </div>
            <div className="es" style={{ fontSize: 12.5, lineHeight: 1.5, maxHeight: 300, overflowY: "auto", ...JUSTIFIED }}>
              {(() => {
                const [cover, rest] = splitCover(info.m.info);
                return (
                  <>
                    {cover && <Cover src={cover} title={info.m.title} width={70} />}
                    {renderHtml(rest)}
                  </>
                );
              })()}
            </div>
            <div className="hint" style={{ fontSize: 12 }}>
              {info.m.source === "bundled" ? t("Built in") : t("From {source}", { source: t(SOURCE[info.m.source]) })}
            </div>
          </div>
        </Popover>
      )}
    </div>
  );
}
