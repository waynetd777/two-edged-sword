// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The reading plans, kept on the phone. Their logic is the desktop's plans.ts, unchanged: the same
// plans, days, ticks and catching up.

import { useSyncExternalStore } from "react";
import { buildPlan as buildShared, Plan, PLAN_CHOICES, type PlanChoice, Sizes, withPlanStarted } from "./plansShared";
import { api, save, saved } from "./api";

let plans: Plan[] = saved<Plan[]>("plans", []);
const watchers = new Set<() => void>();

export const plansStore = {
  get: () => plans,
  set(f: (p: Plan[]) => Plan[]) {
    plans = f(plans);
    save("plans", plans);
    watchers.forEach((w) => w());
  },
  subscribe(f: () => void) {
    watchers.add(f);
    return () => {
      watchers.delete(f);
    };
  },
  /** One plan changed. */
  update(p: Plan) {
    plansStore.set((ps) => ps.map((x) => (x.id === p.id ? p : x)));
  },
};

export function usePlans() {
  return useSyncExternalStore(
    (f) => {
      watchers.add(f);
      return () => watchers.delete(f);
    },
    () => plans,
  );
}

// The plans offered and how each is built are the desktop's (plans.ts); here, where the phone loads
// a Bible's chapter sizes and Meyer's passages from.
export type Choice = PlanChoice;
export const CHOICES = PLAN_CHOICES;

/** A new plan, starting today in `bible`, as the desktop's picker starts it. */
export const buildPlan = (choice: Choice, bible: string): Promise<Plan> =>
  buildShared(choice, { bible }, { sizes: (b) => api.chapterSizes(b) as Promise<Sizes>, meyer: () => api.commentaryRanges("meyer") });

/** Starts a plan as the current one; the one before is kept, paused. */
export function startPlan(p: Plan) {
  plansStore.set((ps) => withPlanStarted(ps, p));
}
