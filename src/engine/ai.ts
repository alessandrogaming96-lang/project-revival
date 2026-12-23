import type { DifficultyConfig } from "@/config/difficulty";
import { BODY_HALF } from "./constants";
import { isAttacking } from "./fighter";
import { emptyInput, type Fighter, type InputState, type Projectile } from "./types";

export interface AiState {
  timer: number;
  input: InputState;
}

export function createAi(): AiState {
  return { timer: 0.4, input: emptyInput() };
}

/**
 * CPU: prende una decisione ogni `reaction` secondi e la mantiene fino alla successiva.
 * Tutti i parametri arrivano da config/difficulty.ts.
 */
export function aiInput(
  ai: AiState,
  me: Fighter,
  opp: Fighter,
  projectiles: Projectile[],
  diff: DifficultyConfig,
  dt: number,
): InputState {
  ai.timer -= dt;
  if (ai.timer > 0) {
    const out = { ...ai.input };
    // I pulsanti a pressione singola valgono per un solo frame.
    ai.input.light = false;
    ai.input.heavy = false;
    ai.input.special = false;
    ai.input.up = false;
    return out;
  }

  const next = emptyInput();
  const dx = opp.x - me.x;
  const dist = Math.abs(dx);
  const toward: "left" | "right" = dx >= 0 ? "right" : "left";
  const away: "left" | "right" = dx >= 0 ? "left" : "right";
  const hitRange = BODY_HALF * 2 + me.cfg.reach;
  const engage = hitRange * diff.engageFactor;
  let duration = diff.reaction * (0.8 + Math.random() * 0.5);

  const meleeThreat = isAttacking(opp) && dist < BODY_HALF * 2 + opp.cfg.reach + 110;
  const boltThreat = projectiles.some(
    (p) => p.owner !== me.index && !p.dead && (me.x - p.x) * p.vx > 0 && Math.abs(me.x - p.x) < 300,
  );

  if (opp.state === "ko") {
    // Niente da fare: resta fermo.
  } else if ((meleeThreat || boltThreat) && Math.random() < diff.guardChance) {
    next.guard = true;
    duration = Math.max(0.3, diff.reaction);
  } else if (
    me.energy >= me.cfg.specialCost &&
    Math.random() < diff.specialChance &&
    (me.cfg.specialType === "bolt" ? dist > 170 : dist < 340)
  ) {
    next.special = true;
  } else if (dist > engage) {
    next[toward] = true;
    if (Math.random() < 0.05) next.up = true;
  } else if (Math.random() < diff.aggression) {
    if (Math.random() < 0.35) next.heavy = true;
    else next.light = true;
    if (Math.random() < 0.15) next.down = true;
  } else if (Math.random() < 0.35) {
    next[away] = true;
  }

  ai.input = next;
  ai.timer = duration;
  const out = { ...next };
  ai.input.light = false;
  ai.input.heavy = false;
  ai.input.special = false;
  ai.input.up = false;
  return out;
}
