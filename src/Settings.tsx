// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { ReactNode, useEffect, useRef, useState } from "react";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { invoke } from "@tauri-apps/api/core";
import { emit, listen } from "@tauri-apps/api/event";
import { api } from "./api";
import { Icon } from "./icons";
import { openUrl } from "@tauri-apps/plugin-opener";
import { HL, HL_DOT, hlLabel, VoiceSelect } from "./Read";
import { BibleSelect, Topbar } from "./Shell";
import { modelGroups, PROVIDER_NAME, pickModel, refreshAssistant, useAssistant } from "./assistant";
import { bidiIsolate, LANGS, Lang, pn, t, tIn, unchecked } from "./i18n";
import { READ_FONTS, READ_SIZE, ReadFont, useApp } from "./state";
import { confirmDelete, Popover, SearchList, Seg, Switch } from "./ui";
import { WEBSITE } from "./website";
import { isLinux, isMac, MACHINE, OS, shortcut } from "./keys";
import { deviceLevel, deviceLine } from "./syncStatus";
import { READ_SAMPLE } from "./reading";
import { takeOpenAtPhones, useSyncDevices } from "./syncDevices";

function Section({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  return (
    <div data-help={id} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <span className="label" style={{ paddingInlineStart: 4 }}>
        {title}
      </span>
      <div className="card" style={{ overflow: "hidden" }}>
        {children}
      </div>
    </div>
  );
}
function Row({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "220px minmax(0,1fr)",
        gap: 16,
        alignItems: "center",
        padding: "10px 16px",
        borderBottom: "1px solid var(--border)",
        minHeight: 28,
      }}
    >
      <span style={{ fontSize: 13 }}>{label}</span>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 3 }}>
        {children}
        {hint && <span className="hint">{hint}</span>}
      </div>
    </div>
  );
}

/** The downloadable neural voices (neural.rs): one line per model, with its download. */
function NeuralVoices() {
  const [models, setModels] = useState<{ id: string; name: string; size_mb: number; installed: boolean; downloading: boolean }[]>([]);
  const [pct, setPct] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api
      .neuralModels()
      .then(setModels)
      .catch(() => {});
    const un = listen<{ model: string; done: number; total: number; error: string | null }>("neural", ({ payload: e }) => {
      if (e.error) {
        setError(e.error);
        setPct((p) => ({ ...p, [e.model]: 0 }));
        api
          .neuralModels()
          .then(setModels)
          .catch(() => {});
      } else if (e.done > 0 && e.total > 0) {
        setPct((p) => ({ ...p, [e.model]: Math.round((100 * e.done) / e.total) }));
      } else {
        setPct((p) => ({ ...p, [e.model]: 0 }));
        api
          .neuralModels()
          .then(setModels)
          .catch(() => {});
      }
    });
    return () => void un.then((f) => f());
  }, []);
  if (!models.length) return null;
  const reload = () =>
    api
      .neuralModels()
      .then(setModels)
      .catch(() => {});
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {models.map((m) => (
        <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {m.name} · {m.size_mb} MB
          </span>
          {pct[m.id] ? (
            <span className="hint">{t("Downloading… {pct}%", { pct: String(pct[m.id]) })}</span>
          ) : m.downloading ? (
            <span className="hint">{t("Downloading…")}</span>
          ) : m.installed ? (
            <button className="btn" onClick={() => void api.neuralRemove(m.id).then(reload)}>
              {t("Remove")}
            </button>
          ) : (
            <button
              className="btn"
              onClick={() => {
                setError(null);
                void api.neuralDownload(m.id);
              }}
            >
              {t("Download")}
            </button>
          )}
        </div>
      ))}
      {error && <span className="hint">{error}</span>}
    </div>
  );
}

export function SettingsScreen() {
  const app = useApp();
  const s = app.settings;
  const asst = useAssistant();
  useEffect(() => {
    refreshAssistant();
  }, []);
  const chooseDir = () =>
    openDialog({ directory: true, defaultPath: app.journalDir })
      .then((d) => {
        if (typeof d === "string") app.set({ journalDir: d });
      })
      .catch((e) => app.toast(String(e)));
  return (
    <div className="main">
      <Topbar />
      <div className="scroll" style={{ flexGrow: 1 }}>
        <div style={{ maxWidth: 820, margin: "0 auto", padding: "20px 28px 60px", display: "flex", flexDirection: "column", gap: 18 }}>
          <h1 style={{ margin: 0, font: "500 30px/1 var(--display)" }}>{t("Settings")}</h1>
          <Section id="appearance" title={t("Appearance")}>
            <Row label={t("Theme")}>
              <Seg
                value={(s.theme as string) === "midnight" ? "dark" : s.theme}
                options={[
                  ["auto", t("Match {os}", { os: OS })],
                  ["light", t("Light")],
                  ["dark", t("Dark")],
                ]}
                onChange={(v) => app.set({ theme: v })}
              />
            </Row>
            <Row
              label={t("Language")}
              hint={
                unchecked(s.language)
                  ? `${t("The interface language; Arabic and Hebrew read right to left.")} ${t("This translation hasn't yet been read through by someone who speaks the language. Corrections are welcome on GitHub.")}`
                  : t("The interface language; Arabic and Hebrew read right to left.")
              }
            >
              <select
                className="btn"
                style={{ maxWidth: "min(360px, 100%)" }}
                value={s.language}
                onChange={(e) => app.set({ language: e.target.value as Lang })}
              >
                {LANGS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {/* the endonym first, so a lost user still finds their own language; the English
                        name after it, so everyone else can tell עברית from Ελληνικά */}
                    {l.id === "en" ? l.label : `${l.label} · ${new Intl.DisplayNames(["en"], { type: "language" }).of(l.id)}`}
                    {unchecked(l.id) ? ` · ${tIn(l.id, "not yet checked")}` : ""}
                  </option>
                ))}
              </select>
            </Row>
            <Row label={t("Reading font")}>
              <Seg
                value={s.readFont}
                options={Object.entries(READ_FONTS).map(([k, f]) => [k as ReadFont, f.label])}
                onChange={(v) => app.set({ readFont: v })}
              />
            </Row>
            <Row label={t("Reading text size")}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 12 }}>A</span>
                <input
                  type="range"
                  min={READ_SIZE.min}
                  max={READ_SIZE.max}
                  value={s.readSize}
                  onChange={(e) => app.set({ readSize: +e.target.value })}
                  aria-label={t("Reading text size")}
                  style={{ width: 200 }}
                />
                <span style={{ fontSize: 18 }}>A</span>
                <span className="n">{s.readSize} px</span>
              </div>
              <div style={{ font: `400 ${s.readSize}px/1.6 var(--serif)`, marginTop: 6 }}>
                <span dir="ltr" className={s.redLetters ? "red" : undefined}>
                  {READ_SAMPLE}
                </span>
              </div>
            </Row>
            <Row label={t("Words of Jesus in red")}>
              <Switch on={s.redLetters} onChange={(v) => app.set({ redLetters: v })} />
            </Row>
            <Row
              label={t("Greek and Hebrew Bibles")}
              hint={t(
                "For those with Strong's numbers but no English of their own, such as Hebrew OT+ and Greek NT BYZ+: each word's commonest rendering in the KJV, from your concordance.",
              )}
            >
              <Switch on={s.kjvGlosses} onChange={(v) => app.set({ kjvGlosses: v })}>
                {t("English under each word")}
              </Switch>
            </Row>
            <Row
              label={t("Copying verses")}
              hint={shortcut(t("⌘C or Copy on the verse toolbar. The reference and translation always go on the last line."))}
            >
              <Switch on={s.copyNumbers} onChange={(v) => app.set({ copyNumbers: v })}>
                {t("Include verse numbers")}
              </Switch>
            </Row>
            <Row label={t("Show verses as")}>
              <Seg
                value={s.layout}
                options={[
                  ["verse", t("One per line")],
                  ["paragraph", t("Paragraphs")],
                ]}
                onChange={(v) => app.set({ layout: v })}
              />
            </Row>
          </Section>
          <Section id="bibles" title={t("Bibles")}>
            <Row label={t("Default translation")}>
              <BibleSelect titled all value={app.defaultBible} onChange={app.setDefaultBible} style={{ maxWidth: "min(360px, 100%)" }} />
            </Row>
            <Row
              label={t("Favourite translations")}
              hint={t("Up to three. Buttons to the left of Paragraph and Verse in the reader switch to them.")}
            >
              <FavBibles />
            </Row>
            <Row label={t("Compare starts with")} hint={t("Change them on the Compare screen.")}>
              <div style={{ display: "flex", gap: 5 }}>
                {s.compare.map((c) => (
                  <span key={c} className="chip" style={{ cursor: "default" }}>
                    {app.mod("bible", c)?.abbrev ?? c}
                  </span>
                ))}
              </div>
            </Row>
            <Row label={t("Library")} hint={t("Checked for new modules each time the app opens, or press Rescan on the Library screen.")}>
              <span style={{ fontSize: 12.5 }}>
                {isMac ? "e-Sword X · " : ""}
                {pn(app.lib?.modules.length ?? 0, "{n} module · read-only", "{n} modules · read-only")}
              </span>
            </Row>
          </Section>
          <Section id="highlights" title={t("Highlights")}>
            <Row
              label={t("Colour names")}
              hint={t(
                "What each colour stands for, such as a theme. The highlight pickers show the names; leave one blank to keep the colour's own name.",
              )}
            >
              <HlNames />
            </Row>
          </Section>
          <Section id="listening" title={t("Listening")}>
            <Row
              label={t("Voice")}
              hint={
                isMac
                  ? t("More voices: System Settings › Accessibility › Spoken Content › System Voice › Manage Voices.")
                  : isLinux
                    ? undefined // its web view has no voices: the natural ones below are the only ones
                    : t("More voices: Windows Settings › Time & language › Speech › Add voices.")
              }
            >
              <div style={{ width: 320 }}>
                <VoiceSelect />
              </div>
            </Row>
            <Row
              label={t("Natural offline voices")}
              hint={t(
                "Kokoro speaks English, Chinese, Spanish, French, Italian, Japanese, Portuguese and Hindi without the internet. Downloaded once; then choose a voice above.",
              )}
            >
              <NeuralVoices />
            </Row>
            <Row
              label={t("Hebrew voice")}
              hint={
                isMac
                  ? t("For the Hebrew Bibles and the Targums. macOS's Hebrew voices (Carmit) speak the modern pronunciation.")
                  : t("For the Hebrew Bibles and the Targums. Windows' Hebrew voice (Asaf) speaks the modern pronunciation.")
              }
            >
              <div style={{ width: 320 }}>
                <VoiceSelect lang="he" />
              </div>
            </Row>
            <Row
              label={t("Greek voice")}
              hint={
                isMac
                  ? t("For the Greek Bibles. macOS's Greek voices (Melina) speak the modern pronunciation.")
                  : t("For the Greek Bibles. Windows' Greek voice (Stefanos) speaks the modern pronunciation.")
              }
            >
              <div style={{ width: 320 }}>
                <VoiceSelect lang="el" />
              </div>
            </Row>
            <Row
              label={t("Latin voice")}
              hint={t("For the Latin Vulgates. An Italian voice ({names}) says Church Latin the way it is said.", {
                names: isMac ? "Alice, Luca, Federica" : "Elsa, Cosimo",
              })}
            >
              <div style={{ width: 320 }}>
                <VoiceSelect lang="la" />
              </div>
            </Row>
            <Row
              label={t("Pronunciations")}
              hint={t("Words the voices say wrong, written the way they say them right — one “word = how to say it” per line.")}
            >
              <textarea
                rows={3}
                value={s.pronunciations}
                onChange={(e) => app.set({ pronunciations: e.target.value })}
                placeholder={"Sanhedrin = san-HED-rin\nBeelzebub = bee-EL-zee-ub"}
                aria-label={t("Pronunciations")}
                style={{ width: 320, fontFamily: "inherit", resize: "vertical" }}
              />
            </Row>
            <Row label={t("Speed")}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <input
                  type="range"
                  min={0.5}
                  max={2}
                  step={0.05}
                  value={s.rate}
                  onChange={(e) => app.set({ rate: Math.round(+e.target.value * 100) / 100 })}
                  aria-label={t("Speed")}
                  style={{ width: 200 }}
                />
                <b>{s.rate}×</b>
              </div>
            </Row>
            <Row label={t("While reading aloud")}>
              <Switch on={s.highlightWords} onChange={(v) => app.set({ highlightWords: v })}>
                {t("Highlight each word")}
              </Switch>
              <Switch on={s.continueChapter} onChange={(v) => app.set({ continueChapter: v })}>
                {t("Continue into the next chapter")}
              </Switch>
              <Switch on={s.continueEntry} onChange={(v) => app.set({ continueEntry: v })}>
                {t("Continue into the next journal entry")}
              </Switch>
              <Switch on={s.readNumbers} onChange={(v) => app.set({ readNumbers: v })}>
                {t("Read verse numbers")}
              </Switch>
            </Row>
            <Row label={t("While a song plays")} hint={t("Behind the words on the Lyrics page, in the artwork's colours.")}>
              <Switch on={s.songVisions} onChange={(v) => app.set({ songVisions: v })}>
                {t("Show pictures: a cross, a dove, stars and more")}
              </Switch>
              <Switch on={s.songVerses} onChange={(v) => app.set({ songVerses: v })}>
                {t("Show a verse beneath each picture")}
              </Switch>
            </Row>
            {s.songVisions && s.songVerses && (
              <Row label={t("Verses from")} hint={t("A picture whose verse isn't in this Bible is shown without one.")}>
                <BibleSelect
                  titled
                  value={s.songVerseBible || app.defaultBible}
                  onChange={(id) => app.set({ songVerseBible: id })}
                  style={{ maxWidth: "min(360px, 100%)" }}
                />
              </Row>
            )}
          </Section>
          <Section id="journal" title={t("Journal")}>
            <Row
              label={t("Save journal to")}
              hint={t(
                "One Markdown file per month, e.g. 2026-09.md. Choose a folder your Markdown notes app (such as Brainstead) uses, and the entries show there too.",
              )}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <code style={{ fontSize: 12 }}>{app.journalDir.replace(/^\/Users\/[^/]+/, "~")}</code>
                <button className="btn small" type="button" onClick={chooseDir}>
                  {t("Change…")}
                </button>
                {s.journalDir && (
                  <button className="btn small" type="button" onClick={() => app.set({ journalDir: "" })}>
                    {t("Use default")}
                  </button>
                )}
              </div>
            </Row>
            <Row label={t("Show notes beside verses")}>
              <Switch on={s.showNotes} onChange={(v) => app.set({ showNotes: v })} />
            </Row>
            <Row
              label={t("Check grammar")}
              hint={
                isMac
                  ? t("With spelling, by Harper, on this Mac: a blue underline, and a click explains it.")
                  : t("With spelling, by Harper, on this PC: a blue underline, and a click explains it.")
              }
            >
              <Switch on={s.journalGrammar ?? true} onChange={(v) => app.set({ journalGrammar: v })} />
            </Row>
          </Section>
          <Section id="ai-assistant" title={t("AI assistant")}>
            {(["claude", "codex", "antigravity", "copilot"] as const).map((k) => {
              const c = asst.status?.[k];
              return (
                <Row key={k} label={PROVIDER_NAME[k]}>
                  {!c ? (
                    <span className="n">{t("Checking…")}</span>
                  ) : c.path ? (
                    <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5 }}>
                      <Icon name="check" style={{ color: "var(--good)" }} />
                      {t("Found · {version}", { version: c.version ?? t("version unknown") })}
                      {k !== "claude" && !c.models.length ? t(" · no models: run it once in Terminal to sign in") : ""}
                    </span>
                  ) : (
                    <span className="n">{t("Not installed")}</span>
                  )}
                </Row>
              );
            })}
            {asst.status && !asst.available && (
              <div className="hint">
                {t(
                  "Install Claude Code, Codex, Antigravity or GitHub Copilot and sign in, and Ask appears throughout the app. Until then it stays hidden.",
                )}
              </div>
            )}
            {asst.models.length > 0 && (
              <Row label={t("Default model")}>
                <select
                  className="btn"
                  style={{ maxWidth: "min(360px, 100%)" }}
                  value={pickModel(s.model, asst.models)}
                  onChange={(e) => app.set({ model: e.target.value })}
                >
                  {modelGroups(asst.models).map((g) => (
                    <optgroup key={g.provider} label={g.name}>
                      {g.models.map((m) => (
                        <option key={m.id} value={m.id}>
                          {bidiIsolate(m.name)}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </Row>
            )}
            <Row
              label={t("Search my library")}
              hint={t(
                "In a chat about a passage, the assistant can search every commentary on it, the lexicon entries for its words, your dictionaries and your other Bibles, and does when the question calls for them.",
              )}
            >
              <Switch on={s.includeCommentaries} onChange={(v) => app.set({ includeCommentaries: v })} />
            </Row>
            <Row
              label={t("Include my journal")}
              hint={t(
                "With Search my library on, a chat about a passage can also draw on your journal entries linked to it: your prayers, notes and sermons. They go to the AI (Anthropic, OpenAI, GitHub or Google) with your questions.",
              )}
            >
              <Switch on={s.askJournal} onChange={(v) => app.set({ askJournal: v })} />
            </Row>
            <Row
              label={t("Suggest a next question")}
              hint={t(
                "After each answer, the assistant reads the last few questions and answers and offers a follow-up in the empty box; → or Tab types it in. It's one more call to the assistant per answer.",
              )}
            >
              <Switch on={s.askSuggest} onChange={(v) => app.set({ askSuggest: v })} />
            </Row>
            <Row
              label={t("Licensed text")}
              hint={t(
                "When off, no copyrighted module's text is sent: questions about the NIV, ESV and other licensed Bibles send public-domain text instead, and licensed commentaries, lexicons, dictionaries and books are left out.",
              )}
            >
              <Switch on={s.allowLicensed} onChange={(v) => app.set({ allowLicensed: v })}>
                {t("Allow their text to be sent")}
              </Switch>
            </Row>
            <Row
              label={t("Chats")}
              hint={t("Kept on this {machine}. Delete one from the Recent menu on any Ask card.", { machine: MACHINE })}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 12.5 }}>{pn(app.chats.length, "{n} chat", "{n} chats")}</span>
                <button
                  className="btn small"
                  type="button"
                  disabled={!app.chats.length}
                  onClick={async () => {
                    if (await confirmDelete(pn(app.chats.length, "Delete all {n} chat?", "Delete all {n} chats?"))) app.setChats(() => []);
                  }}
                >
                  <Icon name="trash" size={13} />
                  {t("Delete all chats")}
                </button>
              </div>
            </Row>
          </Section>
          <Section id="quiet-time" title={t("Quiet time")}>
            <Row
              label={t("Daily reminder")}
              hint={
                isMac
                  ? t(
                      "A notification at this time if today's reading isn't done. The app keeps running in the menu bar after its window is closed; it can't remind you once you quit it.",
                    )
                  : t(
                      "A notification at this time if today's reading isn't done. The app keeps running in the notification area after its window is closed; it can't remind you once you quit it.",
                    )
              }
            >
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <Switch on={s.reminder} onChange={(v) => app.set({ reminder: v })}>
                  {t("Remind me")}
                </Switch>
                <input
                  className="btn"
                  type="time"
                  value={s.reminderTime}
                  disabled={!s.reminder}
                  onChange={(e) => e.target.value && app.set({ reminderTime: e.target.value })}
                />
              </div>
            </Row>
            <Row label={t("When I fall behind")}>
              <select
                className="btn"
                style={{ maxWidth: "min(360px, 100%)" }}
                value={s.whenBehind}
                onChange={(e) => app.set({ whenBehind: e.target.value as typeof s.whenBehind })}
              >
                <option value="ask">{t("Ask me each time")}</option>
                <option value="move">{t("Move the rest later")}</option>
                <option value="skip">{t("Skip the missed readings")}</option>
              </select>
            </Row>
          </Section>
          <Phones />
          <AppVersion />
        </div>
      </div>
    </div>
  );
}

/** Phones and tablets with the phone app, paired to sync with this computer (sync.rs): a code to pair
 *  one, and those paired, with when each last synced. */
function Phones() {
  const { devices, now } = useSyncDevices();
  const [code, setCode] = useState<{ code: string; name: string; at: string } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const showing = useRef(false);
  showing.current = !!code;
  useEffect(() => {
    // Paired: the code is used up.
    const un = listen("sync-devices", () => setCode(null));
    // Opened from the sidebar's sync dot: here, in view.
    const toHere = () => document.querySelector('[data-help="phones-and-tablets"]')?.scrollIntoView({ block: "start" });
    if (takeOpenAtPhones()) window.setTimeout(toHere, 50);
    const asked = () => {
      takeOpenAtPhones();
      toHere();
    };
    window.addEventListener("tes-open-phones", asked);
    // Five wrong tries: the code stops working.
    const gone = listen("sync-code", () => {
      setCode(null);
      setNote(t("That code was entered wrongly too many times, so it no longer works. Show a new one to try again."));
    });
    return () => {
      un.then((u) => u());
      gone.then((u) => u());
      window.removeEventListener("tes-open-phones", asked);
      // A code works only while it's showing here.
      if (showing.current) invoke("sync_cancel_code").catch(() => {});
    };
  }, []);
  // It works for two minutes.
  useEffect(() => {
    if (!code) return;
    const timer = window.setTimeout(() => {
      setCode(null);
      setNote(t("The pairing code has run out. Show a new one to pair."));
    }, 120_000);
    return () => window.clearTimeout(timer);
  }, [code]);
  return (
    <Section id="phones-and-tablets" title={t("Phones and tablets")}>
      {devices.map((d) => (
        <Row key={d.id} label={d.name} hint={<span className={`syncline sync-${deviceLevel(d, now)}`}>{deviceLine(d, now)}</span>}>
          <button
            className="btn small"
            onClick={() =>
              invoke("sync_forget", { id: d.id })
                .then(() => emit("sync-devices"))
                .catch(() => {})
            }
          >
            {t("Forget")}
          </button>
        </Row>
      ))}
      <Row
        label={devices.length ? t("Pair another") : t("Pair a phone or tablet")}
        hint={t(
          "Bookmarks, highlights, reading plans, Recent and your place in each book sync with the phone app whenever it's on the same Wi-Fi as this computer.",
        )}
      >
        {code ? (
          <span style={{ fontSize: 13 }}>
            {t("In the phone app, go to More › Settings › Sync and enter")}{" "}
            <b style={{ fontSize: 18, letterSpacing: "0.12em" }}>{code.code}</b>{" "}
            {t("(for “{name}”). It works for 2 minutes, while this is open.", { name: code.name })}
            {code.at && (
              <>
                {" "}
                {t("If the phone doesn't find this computer, enter its address:")} <b>{code.at}</b>
              </>
            )}
          </span>
        ) : (
          <span style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {note && <span style={{ fontSize: 13 }}>{note}</span>}
            <button
              className="btn small"
              onClick={() =>
                invoke<[string, string, number, string]>("sync_pair_code")
                  .then(([c, name, port, ip]) => {
                    setNote(null);
                    setCode({ code: c, name, at: ip ? `${ip}${port === 47615 ? "" : `:${port}`}` : "" });
                  })
                  .catch((e) => setNote(String(e).replace(/^Error: /, "")))
              }
            >
              {t("Show a pairing code")}
            </button>
          </span>
        )}
      </Row>
    </Section>
  );
}

/** The favourite Bibles: chips to take one off, and Add while there are fewer than three. */
/** A name for each highlight colour, saved as it's typed. */
function HlNames() {
  const app = useApp();
  const names = app.settings.hlNames ?? {};
  return (
    <div className="hlnames" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "6px 14px", width: "100%" }}>
      {HL.map((c) => (
        <label key={c} style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="dot" title={hlLabel(c, names)} style={{ background: HL_DOT[c], flexShrink: 0 }} />
          <input
            className="btn"
            style={{ flexGrow: 1, minWidth: 0 }}
            value={names[c] ?? ""}
            // the colour's own name, as the pickers show it (ReaderTools.tsx translates these)
            placeholder={hlLabel(c, {})}
            aria-label={t("Name for {colour}", { colour: c })}
            onChange={(e) => app.set({ hlNames: { ...names, [c]: e.target.value } })}
          />
        </label>
      ))}
    </div>
  );
}

/** "Two-edged Sword 1.0.3 (build 20260927.142514)", under the last section, with the licence and a Website button. */
function AppVersion() {
  const [v, setV] = useState<[string, string] | null>(null);
  useEffect(() => {
    api
      .appVersion()
      .then(setV)
      .catch(() => {});
  }, []);
  if (!v) return null;
  return (
    <div className="hint" style={{ textAlign: "center", userSelect: "text", display: "flex", flexDirection: "column", gap: 2 }}>
      <span>{t("Two-edged Sword {version} (build {build})", { version: v[0], build: v[1] })}</span>
      <span>{t("Free software under the GNU General Public License, version 3 or later")}</span>
      <span style={{ marginTop: 6 }}>
        <button className="btn" title={t("Open the Two-edged Sword website")} onClick={() => void openUrl(WEBSITE)}>
          <Icon name="globe" size={14} /> {t("Website")}
        </button>
        <button className="btn" style={{ marginInlineStart: 6 }} onClick={() => void api.checkForUpdates()}>
          <Icon name="refresh" size={14} /> {t("Check for Updates…")}
        </button>
      </span>
    </div>
  );
}

function FavBibles() {
  const app = useApp();
  const favs = app.settings.favBibles ?? [];
  const [a, setA] = useState<DOMRect | null>(null);
  const set = (next: string[]) => app.set({ favBibles: next });
  return (
    <div style={{ display: "flex", gap: 5, flexWrap: "wrap", alignItems: "center" }}>
      {favs.map((id) => (
        <span key={id} className="chip" style={{ cursor: "default" }} title={app.mod("bible", id)?.title}>
          {app.mod("bible", id)?.abbrev ?? id}
          <button
            className="ibtn"
            type="button"
            aria-label={t("Remove {name}", { name: app.mod("bible", id)?.abbrev ?? id })}
            title={t("Remove")}
            style={{ width: 16, height: 16 }}
            onClick={() => set(favs.filter((x) => x !== id))}
          >
            <Icon name="x" size={11} />
          </button>
        </span>
      ))}
      {favs.length < 3 && (
        <button className="btn small" type="button" onClick={(e) => setA(e.currentTarget.getBoundingClientRect())}>
          <Icon name="plus" />
          {t("Add")}
        </button>
      )}
      {!favs.length && <span className="n">{t("None yet")}</span>}
      {a && (
        <Popover anchor={a} onClose={() => setA(null)} width={380} style={{ padding: 0, overflow: "hidden" }}>
          <SearchList
            placeholder={t("Find a Bible")}
            onClose={() => setA(null)}
            onPick={(id) => {
              setA(null);
              if (!favs.includes(id)) set([...favs, id].slice(0, 3));
            }}
            items={app.bibles
              .filter((b) => !favs.includes(b.id))
              .map((b) => ({ key: b.id, label: b.abbrev, sub: b.title, title: b.title, terms: b.id }))}
          />
        </Popover>
      )}
    </div>
  );
}
