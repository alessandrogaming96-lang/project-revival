// Mappature di tastiera e controller. Le azioni sono le stesse per entrambi i giocatori.

export type ActionKey = "left" | "right" | "up" | "down" | "light" | "heavy" | "special" | "guard";

export const KEYS_P1: Record<ActionKey, string> = {
  left: "KeyA",
  right: "KeyD",
  up: "KeyW",
  down: "KeyS",
  light: "KeyF",
  heavy: "KeyG",
  special: "KeyH",
  guard: "ShiftLeft",
};

export const KEYS_P2: Record<ActionKey, string> = {
  left: "ArrowLeft",
  right: "ArrowRight",
  up: "ArrowUp",
  down: "ArrowDown",
  light: "KeyJ",
  heavy: "KeyK",
  special: "KeyL",
  guard: "ShiftRight",
};

export const PAUSE_KEYS = ["Escape", "KeyP"];

/** Indici della mappatura "standard" della Gamepad API. */
export const PAD = {
  light: [0, 2], // Croce/Quadrato — A/X
  heavy: [1, 3], // Cerchio/Triangolo — B/Y
  guard: [4, 6], // L1/L2 — LB/LT
  special: [5, 7], // R1/R2 — RB/RT
  pause: [9], // Options/Start
  dpadUp: 12,
  dpadDown: 13,
  dpadLeft: 14,
  dpadRight: 15,
  confirm: [0],
  back: [1],
  /** Zona morta dello stick sinistro */
  deadzone: 0.2,
  /** Soglia verticale dello stick per salto e abbassamento */
  verticalThreshold: 0.55,
} as const;
