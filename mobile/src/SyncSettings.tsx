// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// ☰ › Settings › Sync: pairing with Two-edged Sword on a computer, and how syncing with it is going
// (phoneSync.ts).

import { Fragment, type ReactNode, useEffect, useState } from "react";
import { scene } from "./api";
import { t } from "../../src/i18n";
import { discover, pair, pairAgain, syncLine, unpair, useSync, useSyncTap } from "./phoneSync";
import { deviceName } from "./platform";

type Found = Awaited<ReturnType<typeof discover>>[number];

/** A translated sentence with some of its {placeholders} as elements (a name in bold), in the order the
 *  translation puts them. */
function rich(s: string, parts: Record<string, ReactNode>): ReactNode {
  return s.split(/(\{\w+\})/).map((x, i) => {
    const k = /^\{(\w+)\}$/.exec(x)?.[1];
    return <Fragment key={i}>{k && k in parts ? parts[k] : x}</Fragment>;
  });
}

export function SyncSettings() {
  const s = useSync();
  const [step, setStep] = useState<"idle" | "looking" | "pick" | "code">("idle");
  const [found, setFound] = useState<Found[]>([]);
  const [chosen, setChosen] = useState<Found | null>(null);
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [addr, setAddr] = useState("");
  const tap = useSyncTap();
  /** An address typed in (as the computer's pairing code shows it), for when it isn't found. */
  const byAddress = () => {
    const [host, port] = addr.trim().split(":");
    if (!host) return;
    setChosen({ name: host, host, port: Number(port) || 47615 });
    setStep("code");
  };

  // Debug: syncnone shows "No computer found", synccode the code step.
  useEffect(() => {
    scene.then((sc) => {
      if (sc.includes("syncnone") || sc.includes("synccode")) unpair();
      if (sc.includes("syncnone")) {
        setAddr("192,168,1,157".replace(/,/g, "."));
        setStep("pick");
      }
      if (sc.includes("synccode")) {
        setChosen({ name: "MacBook Pro", host: "192.168.1.20", port: 47615 });
        setCode("123456");
        setStep("code");
      }
      if (["syncnone", "synccode", "syncok", "syncamber", "syncred"].some((x) => sc.includes(x)))
        setTimeout(() => document.getElementById("sync")?.scrollIntoView(), 600);
    });
  }, []);
  const look = async () => {
    setErr(null);
    setStep("looking");
    const f = await discover();
    setFound(f);
    if (f.length === 1) {
      setChosen(f[0]);
      setStep("code");
    } else setStep("pick");
  };
  const go = async () => {
    if (!chosen) return;
    setBusy(true);
    setErr(null);
    try {
      await pair(chosen, code, deviceName());
      setStep("idle");
      setCode("");
    } catch (e) {
      setErr(String(e).replace(/^Error: /, ""));
    }
    setBusy(false);
  };

  if (s.paired)
    return (
      <div className="card" id="sync">
        <p style={{ margin: "0 0 4px" }}>{rich(t("Syncing with {name}"), { name: <b>{s.paired.name}</b> })}</p>
        <p className="m" style={{ margin: "0 0 10px", overflowWrap: "anywhere" }}>
          {tap.going ? t("Syncing…") : s.needsPairing ? (s.error ?? pairAgain()) : syncLine(s)}
        </p>
        <div style={{ display: "flex", gap: 8 }}>
          {s.needsPairing ? (
            <button
              className="secondary"
              onClick={() => {
                unpair();
                look();
              }}
            >
              {t("Pair again")}
            </button>
          ) : (
            <button className="secondary" disabled={tap.going} onClick={tap.sync}>
              {tap.label}
            </button>
          )}
          <button className="secondary" onClick={unpair}>
            {t("Stop syncing")}
          </button>
        </div>
      </div>
    );

  return (
    <div className="card" id="sync">
      <p className="m" style={{ margin: "0 0 10px" }}>
        {t(
          "Bookmarks, highlights, the journal, the prayer list, reading plans and their steps, your devotional websites, Recent and your place in each book stay the same as in Two-edged Sword on your computer, whenever this device is on the same Wi-Fi.",
        )}
      </p>
      {step === "idle" && (
        <button className="primary" onClick={look}>
          {t("Pair with your computer")}
        </button>
      )}
      {step === "looking" && <p className="m">{t("Looking for Two-edged Sword on this Wi-Fi…")}</p>}
      {step === "pick" &&
        (found.length ? (
          <div className="list">
            {found.map((f) => (
              <button
                key={f.name}
                className="row"
                onClick={() => {
                  setChosen(f);
                  setStep("code");
                }}
              >
                <span className="grow">
                  <bdi>{f.name}</bdi>
                </span>
                <span className="m">›</span>
              </button>
            ))}
          </div>
        ) : (
          <>
            <p className="m">{t("No computer found. Open Two-edged Sword on your computer, on the same Wi-Fi, then try again.")}</p>
            <button className="secondary" onClick={look}>
              {t("Try again")}
            </button>
            <p className="m" style={{ margin: "14px 0 6px" }}>
              {t("Or enter the address the computer shows with its pairing code:")}
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                className="field"
                inputMode="decimal"
                placeholder="192.168.1.20"
                aria-label={t("The computer's address")}
                value={addr}
                // The keypad's decimal key is a comma in some regions (South Africa's among them).
                onChange={(e) => setAddr(e.target.value.replace(/,/g, ".").replace(/[^0-9.:]/g, ""))}
                style={{ flex: 1, minWidth: 0 }}
              />
              <button className="secondary" style={{ flex: "none" }} disabled={!addr.trim()} onClick={byAddress}>
                {t("Next")}
              </button>
            </div>
          </>
        ))}
      {step === "code" && chosen && (
        <>
          <p style={{ margin: "0 0 8px" }}>
            {rich(t("On {name}, open Settings › Phones and tablets and click {button}. Enter it here:"), {
              name: (
                <b>
                  <bdi>{chosen.name}</bdi>
                </b>
              ),
              button: <b>{t("Show a pairing code")}</b>,
            })}
          </p>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              className="field"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              aria-label={t("Pairing code")}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              style={{ flex: 1, minWidth: 0, fontSize: 20, letterSpacing: "0.15em" }}
            />
            <button className="primary" style={{ flex: "none" }} disabled={busy || code.length !== 6} onClick={go}>
              {busy ? t("Pairing…") : t("Pair")}
            </button>
          </div>
        </>
      )}
      {err && (
        <p className="m" style={{ color: "var(--red)", marginTop: 8, overflowWrap: "anywhere" }}>
          {err}
        </p>
      )}
    </div>
  );
}
