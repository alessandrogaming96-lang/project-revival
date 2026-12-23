import { ROUNDS_TO_WIN } from "./constants";

/** Al meglio dei 3: vince l'incontro chi arriva per primo a 2 round. */
export function matchWinner(wins: readonly [number, number]): 0 | 1 | null {
  if (wins[0] >= ROUNDS_TO_WIN) return 0;
  if (wins[1] >= ROUNDS_TO_WIN) return 1;
  return null;
}

/** Danno effettivo: in parata viene ridotto della frazione guardMitigation. */
export function computeDamage(base: number, guarding: boolean, guardMitigation: number): number {
  if (!guarding) return base;
  const m = Math.min(1, Math.max(0, guardMitigation));
  return base * (1 - m);
}

/** Vincitore del round: null se nessuno è KO o se lo sono entrambi. */
export function roundWinner(hp0: number, hp1: number): 0 | 1 | null {
  if (hp0 <= 0 && hp1 <= 0) return null;
  if (hp1 <= 0) return 0;
  if (hp0 <= 0) return 1;
  return null;
}
