import type { HudState } from "./types";

export interface HudStore {
  get: () => HudState;
  set: (next: HudState) => void;
  subscribe: (fn: () => void) => () => void;
}

/** Ponte minimo tra motore e React: il motore pubblica, la UI si abbona. */
export function createHudStore(initial: HudState): HudStore {
  let state = initial;
  let key = JSON.stringify(initial);
  const subs = new Set<() => void>();
  return {
    get: () => state,
    set: (next) => {
      const k = JSON.stringify(next);
      if (k === key) return;
      key = k;
      state = next;
      subs.forEach((fn) => fn());
    },
    subscribe: (fn) => {
      subs.add(fn);
      return () => {
        subs.delete(fn);
      };
    },
  };
}
