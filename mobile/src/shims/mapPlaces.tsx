// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Stands in for the desktop's MapPlaces.tsx in the phone app (vite.config.ts), whose targets and card are made
// for a mouse. In a book a map shows as a plain picture, which a tap opens full screen; a map's places are in
// Study › Maps (MapsTab.tsx) and its full-screen viewer, read by the same code as the desktop's (src/places.ts).
import { imagePlaces, Place } from "../../../src/places";

export { imagePlaces };
export type { Place };

export function MapPicture({
  src,
  onImage,
}: {
  src: string;
  places: Place[];
  onImage?: (src: string) => void;
  onPick: unknown;
  picked?: Place | null;
}) {
  return <img src={src} alt="" style={{ maxWidth: "100%" }} onClick={() => onImage?.(src)} />;
}
