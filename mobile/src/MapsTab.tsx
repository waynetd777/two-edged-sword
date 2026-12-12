// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { mapHint } from "../../src/study";
import { listen } from "@tauri-apps/api/event";
import { useEffect, useMemo, useState } from "react";
import { book, fmtRef, Ref } from "../../src/bible";
import { pagePictures, Place, placeNote, placesIn, rankMaps, refInBook, refsByBook } from "../../src/places";
import { api, Module, Offer, saved } from "./api";
import { bookTitles } from "./DocView";
import { downloadsBase } from "./Library";

/** A marked place on a map (places.ts): the circle round it, in the picture's pixels, and the verses naming it. */
export type Spot = Place;

/** One map: its pictures, each with its places, and all its places together. */
interface MapPage {
  module: string;
  title: string;
  pictures: { src: string; places: Place[] }[];
  places: Place[];
}

/** A map chapter's pictures and their places (places.ts pagePictures, as the desktop reads them). */
function readMap(module: string, title: string, html: string): MapPage | null {
  const pictures = pagePictures(html);
  return pictures.length ? { module, title, pictures, places: pictures.flatMap((x) => x.places) } : null;
}

/** Every map in the maps books, read once a session. */
let allMaps: Promise<MapPage[]> | null = null;
function loadMaps(books: Module[]) {
  if (!allMaps)
    allMaps = Promise.all(
      books.map(async (m) => {
        const titles = await bookTitles(m.id);
        const pages = await Promise.all(
          titles.map((t) =>
            api
              .article("reference", m.id, t)
              .then((a) => (a ? readMap(m.id, t, a.html) : null))
              .catch(() => null),
          ),
        );
        return pages.filter((p): p is MapPage => !!p);
      }),
    ).then((x) => x.flat());
  return allMaps;
}

/** A place's card: its name, whether its site is sure, and its verses by book, as the desktop's card has them. */
export function PlaceVerses({ place, onGo }: { place: Place; onGo?: (r: Ref) => void }) {
  return (
    <>
      <p className="label">
        {place.name} · {placeNote(place)}
      </p>
      <div className="prose" style={{ fontSize: 14 }}>
        {refsByBook(place.refs).map((rs) => (
          <div key={rs[0].book}>
            {rs.map((r, i) => (
              <span key={i}>
                {i > 0 && ", "}
                <a className="ref" onClick={() => onGo?.(r)}>
                  {refInBook(r, i === 0)}
                </a>
              </span>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

/** A map with rings round some of its places, in the picture's own pixels so they scale with it. */
export function RingedMap({ page, ring, onTap }: { page: { src: string }; ring: Spot[]; onTap?: () => void }) {
  const [size, setSize] = useState<[number, number] | null>(null);
  return (
    <div className="ringed" onClick={onTap}>
      <img src={page.src} alt="" draggable={false} onLoad={(e) => setSize([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])} />
      {size && ring.length > 0 && (
        <svg viewBox={`0 0 ${size[0]} ${size[1]}`} aria-hidden="true">
          {ring.map((s) => (
            <circle key={s.name + s.x} cx={s.x} cy={s.y} r={Math.max(s.r * 1.6, size[0] / 70)} />
          ))}
        </svg>
      )}
    </div>
  );
}

export function MapsTab({
  at,
  modules,
  onChanged,
  onGo,
  onOpen,
}: {
  at: { book: number; chapter: number; verse: number };
  modules: Module[];
  onChanged: () => void;
  onGo: (r: Ref) => void;
  /** Full screen, with the rings. */
  onOpen: (src: string, ring: Spot[], spots: Spot[]) => void;
}) {
  const books = modules.filter((m) => m.kind === "reference" && m.features.includes("Maps"));
  const [maps, setMaps] = useState<MapPage[] | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [place, setPlace] = useState<Spot | null>(null);
  const [all, setAll] = useState(false);

  useEffect(() => {
    if (!books.length) return;
    let live = true;
    loadMaps(books).then((m) => live && setMaps(m));
    return () => {
      live = false;
    };
  }, [books.map((b) => b.id).join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setChosen(null);
    setPlace(null);
  }, [at.book, at.chapter, at.verse]);

  // Maps with a place this verse names first, then this chapter's, then the ones for the book (places.ts).
  const ranked = useMemo(
    () => (maps ? rankMaps(maps, at, mapHint(at.book)) : []),
    [maps, at.book, at.chapter, at.verse], // eslint-disable-line react-hooks/exhaustive-deps -- at's fields, not the object made anew each render
  );

  if (!books.length) return <GetMaps onChanged={onChanged} />;
  if (!maps) return <p className="empty">Opening the maps…</p>;

  const list = all ? maps : ranked;
  const page = maps.find((p) => `${p.module}|${p.title}` === chosen) ?? ranked[0] ?? maps[0];
  if (!page) return <p className="empty">The maps book has no maps.</p>;
  const here = placesIn(page.places, at);

  return (
    <>
      <div className="chips wrap">
        {list.slice(0, all ? undefined : 3).map((p) => (
          <button
            key={p.module + p.title}
            className={`chip ${p === page ? "on" : ""}`}
            onClick={() => {
              setChosen(`${p.module}|${p.title}`);
              setPlace(null);
            }}
          >
            {p.title.replace(/^\d+\.\s*/, "")}
          </button>
        ))}
        <button className="chip" onClick={() => setAll(!all)}>
          {all ? "Fewer" : `All ${maps.length} maps`}
        </button>
      </div>
      {!ranked.length && !all && <p className="m">No map is suggested for {book(at.book).name}; here's the first.</p>}
      {/* Every picture of the map, each with its own places ringed. */}
      {page.pictures.map((pic, i) => {
        const ring = (place ? [place] : here).filter((s) => pic.places.includes(s));
        return (
          <div key={i} style={i ? { marginTop: 8 } : undefined}>
            <RingedMap page={pic} ring={ring} onTap={() => onOpen(pic.src, ring, pic.places)} />
          </div>
        );
      })}
      <p className="m" style={{ margin: "6px 0 12px" }}>
        Tap the map to zoom in, then tap a dot to see its verses.
      </p>
      <p className="label">{here.length ? `Places in ${fmtRef(at)}` : `No place on this map is in ${fmtRef(at)}`}</p>
      {here.length > 0 && (
        <div className="chips wrap" style={{ marginBottom: 12 }}>
          {here.map((s) => (
            <button key={s.name + s.x} className={`chip ${place === s ? "on" : ""}`} onClick={() => setPlace(place === s ? null : s)}>
              {s.name}
            </button>
          ))}
        </div>
      )}
      {place && <PlaceVerses place={place} onGo={onGo} />}
    </>
  );
}

/** No maps book yet: download it here, without going to the Library. */
function GetMaps({ onChanged }: { onChanged: () => void }) {
  const offer = saved<Offer[]>("offers", []).find((o) => o.kind === "reference" && /\bmaps?\b|atlas/i.test(o.title));
  const [going, setGoing] = useState<{ done: number; total: number } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    const un = listen<{ file: string; done: number; total: number }>("download", (e) => {
      if (offer && e.payload.file === offer.file) setGoing({ done: e.payload.done, total: e.payload.total });
    });
    return () => {
      un.then((f) => f());
    };
  }, [offer?.file]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!offer) return <p className="empty">Maps come from the Library: open it once while online, then come back.</p>;
  const get = () => {
    setErr(null);
    setGoing({ done: 0, total: offer.size });
    api
      .download(downloadsBase() + offer.file + ".gz", offer.file, offer.sha256, offer.size)
      .then(onChanged)
      .catch((e) => {
        setGoing(null);
        setErr(String(e));
      });
  };
  return (
    <div className="card" style={{ marginTop: 4 }}>
      <p style={{ margin: "0 0 4px", fontWeight: 600 }}>{offer.title}</p>
      <p className="m" style={{ margin: "0 0 12px" }}>
        Maps of the Bible's lands, with the places in each verse marked. {(offer.gz / 1e6).toFixed(0)} MB to download.
      </p>
      {going ? (
        <span className="progress">
          <span style={{ width: `${Math.min(100, (going.done / Math.max(1, going.total)) * 100)}%` }} />
        </span>
      ) : (
        <button className="primary" style={{ width: "100%" }} onClick={get}>
          Download the maps
        </button>
      )}
      {err && (
        <p className="m" style={{ color: "var(--red)", marginTop: 8 }}>
          Couldn't download: {err}
        </p>
      )}
    </div>
  );
}
