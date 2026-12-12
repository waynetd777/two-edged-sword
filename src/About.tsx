// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.
import { CSSProperties, useState } from "react";
import { LibrarySource } from "./api";
import { ImageViewer } from "./ImageViewer";

// A module's terms and its About's cover are found the same way on the phone (modules.ts).
export { licenceOf, noDescription, splitCover } from "./modules";

export const SOURCE: Record<LibrarySource, string> = { app: "your modules folder", esword: "e-Sword X", bundled: "built in" };

/** A book's cover at the top right of its About text, which runs round it, justified so it has a straight edge.
 *  A click shows it full screen. */
export function Cover({ src, title, width = 84 }: { src: string; title: string; width?: number }) {
  const [big, setBig] = useState(false);
  return (
    <>
      <img
        src={src}
        alt={`The cover of ${title}`}
        title="Click to enlarge"
        className="zoomable"
        onClick={() => setBig(true)}
        style={{
          float: "right",
          width,
          margin: "2px 0 10px 16px",
          borderRadius: 4,
          boxShadow: "0 1px 6px rgba(0,0,0,.35)",
          cursor: "zoom-in",
        }}
      />
      {big && <ImageViewer images={[src]} start={0} onClose={() => setBig(false)} />}
    </>
  );
}

/** About text set justified, with hyphens so the gaps stay small. */
export const JUSTIFIED: CSSProperties = { textAlign: "justify", hyphens: "auto" };
