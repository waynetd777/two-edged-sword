// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

/** The strings in their groups, worked out as the page is built (vite.config.ts). */
declare module "virtual:groups" {
  const groups: Record<"desktop" | "mobile", { name: string; keys: string[] }[]>;
  export default groups;
}
