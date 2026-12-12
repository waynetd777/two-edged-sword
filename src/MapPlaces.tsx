// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// A map's places, from the HTML image map its picture carries (tools/maps/build.py writes one): a target on
// each dot and name that rings the dot on hover, and, on a click, a card of the place's verses.

import { CSSProperties, useMemo, useState } from "react";
import { Ref } from "./bible";
import { markClear } from "./esword";
import { imagePlaces, Place, placeNote, refInBook, refsByBook } from "./places";
import { Popover } from "./ui";

// What a place is and how a map's are read is shared with the phone (places.ts).
export { imagePlaces };
export type { Place };

// The same place, though the page was parsed again.
const same = (a: Place, b?: Place | null) => !!b && a.x === b.x && a.y === b.y && a.name === b.name;

/** Targets over a picture of `w` × `h` pixels, placed in percentages so they follow its displayed size: over
 *  the whole of a positioned parent the picture's size, or where `style` puts them. */
export function PlaceSpots({
  places,
  w,
  h,
  onPick,
  picked,
  style = { inset: 0 },
}: {
  places: Place[];
  w: number;
  h: number;
  onPick: (p: Place, rect: DOMRect) => void;
  /** The place whose card is open, ringed as on hover. */
  picked?: Place | null;
  style?: CSSProperties;
}) {
  const [hover, setHover] = useState(-1);
  const spots = useMemo(() => {
    const pct = (v: number, of: number) => `${(v / of) * 100}%`;
    const props = (p: Place, i: number) => ({
      onMouseEnter: () => setHover(i),
      onMouseLeave: () => setHover((h) => (h === i ? -1 : h)),
      // Not a drag of the picture (the viewer pans on pointer down), nor a click on it (it opens full screen).
      onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
      onDoubleClick: (e: React.MouseEvent) => e.stopPropagation(),
      onClick: (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const dot = (e.currentTarget.parentElement?.querySelector(`[data-spot="${i}"]`) ?? e.currentTarget) as HTMLElement;
        onPick(p, dot.getBoundingClientRect());
      },
    });
    return places.map((p, i) => {
      const dot: CSSProperties = { left: pct(p.x, w), top: pct(p.y, h), width: `max(${pct(2 * p.r, w)}, 18px)` };
      const l = p.label;
      return (
        <span key={i}>
          <button
            type="button"
            className={`map-spot${hover === i || same(p, picked) ? " on" : ""}`}
            data-spot={i}
            style={dot}
            aria-label={p.sure ? p.name : `${p.name} (site uncertain)`}
            {...props(p, i)}
          />
          {l && (
            <span
              className="map-label"
              style={{ left: pct(l[0], w), top: pct(l[1], h), width: pct(l[2] - l[0], w), height: pct(l[3] - l[1], h) }}
              {...props(p, i)}
            />
          )}
        </span>
      );
    });
  }, [places, w, h, hover, onPick, picked]);
  return (
    <div className="map-spots" style={style}>
      {spots}
    </div>
  );
}

/** A map's picture in a page, with its places to click; a click elsewhere on it opens it full screen. */
export function MapPicture({
  src,
  places,
  onImage,
  onPick,
  picked,
}: {
  src: string;
  places: Place[];
  onImage?: (src: string) => void;
  onPick: (p: Place, rect: DOMRect) => void;
  picked?: Place | null;
}) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  return (
    <span className="map-pic">
      <img
        src={src}
        alt=""
        draggable={false}
        className={onImage ? "zoomable" : undefined}
        onLoad={(e) => {
          markClear(e);
          setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight });
        }}
        onClick={(e) => {
          if (!onImage) return;
          e.stopPropagation();
          onImage(src);
        }}
      />
      {size && <PlaceSpots places={places} w={size.w} h={size.h} onPick={onPick} picked={picked} />}
    </span>
  );
}

/** A place's card: its name and its verses, each showing the verse on hover and opening it on a click. */
export function PlacePopover({
  place,
  anchor,
  onClose,
  onRef,
  onRefHover,
}: {
  place: Place;
  anchor: DOMRect;
  onClose: () => void;
  onRef: (r: Ref) => void;
  onRefHover?: (r: Ref | null, el: HTMLElement | null) => void;
}) {
  const books = refsByBook(place.refs);
  return (
    <Popover anchor={anchor} onClose={onClose} width={340} style={{ maxHeight: 360 }}>
      <div style={{ padding: "12px 14px" }}>
        <div style={{ font: "500 17px/1.25 var(--display)" }}>{place.name}</div>
        <div className="n" style={{ marginBottom: 8 }}>
          {placeNote(place)}
        </div>
        {books.map((rs) => (
          <div key={rs[0].book} style={{ font: "400 13px/1.6 var(--ui)" }}>
            {rs.map((r, i) => (
              <span key={i}>
                {i > 0 && ", "}
                <a
                  className="ref"
                  onClick={(e) => {
                    e.preventDefault();
                    onRef(r);
                  }}
                  onMouseEnter={(e) => onRefHover?.(r, e.currentTarget)}
                  onMouseLeave={() => onRefHover?.(null, null)}
                >
                  {refInBook(r, i === 0)}
                </a>
              </span>
            ))}
          </div>
        ))}
      </div>
    </Popover>
  );
}
