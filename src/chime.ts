// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The bell that ends Quiet time's Be still, the same on every device.

/** A soft bell, made here (no sound file): a few partials of a struck bowl, dying away. */
export function chime() {
  try {
    const ctx = new AudioContext();
    const t = ctx.currentTime;
    for (const [f, g] of [
      [528, 0.22],
      [1056, 0.06],
      [1584, 0.03],
    ]) {
      const o = ctx.createOscillator();
      const v = ctx.createGain();
      o.frequency.value = f;
      v.gain.setValueAtTime(0, t);
      v.gain.linearRampToValueAtTime(g, t + 0.02);
      v.gain.exponentialRampToValueAtTime(0.0001, t + 4);
      o.connect(v).connect(ctx.destination);
      o.start(t);
      o.stop(t + 4.1);
    }
    window.setTimeout(() => ctx.close(), 4500);
  } catch {
    // No sound to be had: the pause still ends.
  }
}
