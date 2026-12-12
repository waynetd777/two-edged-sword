// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

const PATHS = {
  book: (
    <>
      <path d="M4 5h6a3 3 0 0 1 3 3v11a2 2 0 0 0-2-2H4z" />
      <path d="M20 5h-6a3 3 0 0 0-3 3v11a2 2 0 0 1 2-2h7z" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </>
  ),
  library: (
    <>
      <path d="M5 4v16M9.5 4v16" />
      <path d="M13.5 5.2l3.9-1 3.6 14.8-3.9 1z" />
    </>
  ),
  more: (
    <>
      <circle cx="5.5" cy="12" r="1.6" fill="currentColor" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
      <circle cx="18.5" cy="12" r="1.6" fill="currentColor" />
    </>
  ),
  /** Shown in verse layout: tap for paragraphs. */
  paragraph: (
    <>
      <path d="M4 6h16M4 10h16M4 14h16M4 18h10" />
    </>
  ),
  /** Shown in paragraph layout: tap for a verse per line. */
  verses: (
    <>
      <path d="M8 6h12M8 12h12M8 18h12" />
      <circle cx="4" cy="6" r="1" fill="currentColor" />
      <circle cx="4" cy="12" r="1" fill="currentColor" />
      <circle cx="4" cy="18" r="1" fill="currentColor" />
    </>
  ),
  // Two pages of text side by side: translations next to each other.
  compare: (
    <>
      <rect x="2.5" y="3" width="8.5" height="18" rx="1.5" />
      <rect x="13" y="3" width="8.5" height="18" rx="1.5" />
      <path d="M5 7.5h3.5M5 11h3.5M5 14.5h3.5M15.5 7.5h3.5M15.5 11h3.5M15.5 14.5h3.5" strokeWidth={1.4} />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6" />
      <circle cx="12" cy="7.6" r="0.6" fill="currentColor" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M10 11v6M14 11v6" />
      <path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
      <path d="M9 7V4h6v3" />
    </>
  ),
  // A journal entry: a page with lines.
  note: (
    <>
      <path d="M6 3.5h8.5l3.5 3.5v13.5H6z" />
      <path d="M14.5 3.5V7H18M9 11.5h6M9 15h6" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  // Study: a graduation cap.
  study: (
    <>
      <path d="M2.5 9.5L12 5l9.5 4.5L12 14z" />
      <path d="M6.5 11.8v4c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3v-4" />
      <path d="M21.5 9.5v5.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10h16M9 3v4M15 3v4" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
    </>
  ),
  download: <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
  down: <path d="M7 10l5 5 5-5" />,
  speaker: (
    <>
      <path d="M4 9v6h4l5 4V5L8 9H4z" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7" />
      <path d="M19 6a8.5 8.5 0 0 1 0 12" />
    </>
  ),
  play: <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />,
  pause: (
    <>
      <rect x="6.5" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none" />
      <rect x="13.5" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none" />
    </>
  ),
  stop: <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" />,
  /** The next song. */
  skip: (
    <>
      <path d="M6 5.5v13l9.5-6.5z" fill="currentColor" stroke="none" />
      <rect x="16" y="5.5" width="2.5" height="13" rx="1" fill="currentColor" stroke="none" />
    </>
  ),
  bookmark: <path d="M7 4h10v16l-5-4-5 4z" />,
  // The pen alone: the button draws the bar of colour beneath it (Read.tsx hlButton).
  highlighter: <path d="M5.5 16l9.5-9.5 3 3L8.5 19h-3z" />,
  back: <path d="M15 5l-7 7 7 7" />,
  forward: <path d="M9 5l7 7-7 7" />,
  up: <path d="M7 14l5-5 5 5" />,
  star: <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  moon: <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" />,
  refresh: (
    <>
      <path d="M19 12a7 7 0 1 1-2.1-5" />
      <path d="M19 4.5V9h-4.5" />
    </>
  ),
  textsize: (
    <>
      <path d="M4 18l4.5-11L13 18M5.6 14h5.8" />
      <path d="M14 18l3-7 3 7M14.9 16h4.2" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c-2.4 2.4-3.5 5.2-3.5 8.5s1.1 6.1 3.5 8.5c2.4-2.4 3.5-5.2 3.5-8.5S14.4 5.9 12 3.5z" />
    </>
  ),
  music: (
    <>
      <path d="M9 18V6l10-2v12" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="16" r="2.5" />
    </>
  ),
  prayer: <path d="M11 4L8 11.5l-.4 4.5L4.5 19l2 2 4.2-3.4.3-2.6zM13 4l3 7.5.4 4.5 3.1 3-2 2-4.2-3.4-.3-2.6z" />,
  quote: <path d="M5 17c2.5-.5 4-2.5 4-5.5V7H5v5h4M15 17c2.5-.5 4-2.5 4-5.5V7h-4v5h4" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
    </>
  ),
  grip: (
    <>
      {[7, 12, 17].flatMap((y) => [
        <circle key={`a${y}`} cx="9" cy={y} r="1.4" fill="currentColor" stroke="none" />,
        <circle key={`b${y}`} cx="15" cy={y} r="1.4" fill="currentColor" stroke="none" />,
      ])}
    </>
  ),
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24, fill }: { name: IconName; size?: number; fill?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill ?? "none"}
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}
