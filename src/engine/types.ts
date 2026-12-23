import type { ArenaId } from "@/config/arenas";
import type { DifficultyId } from "@/config/difficulty";
import type { FighterConfig, FighterId } from "@/config/fighters";

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  guard: boolean;
  light: boolean;
  heavy: boolean;
  special: boolean;
}

export const emptyInput = (): InputState => ({
  left: false,
  right: false,
  up: false,
  down: false,
  guard: false,
  light: false,
  heavy: false,
  special: false,
});

export type InputSource = "keyboard" | "pad1" | "pad2" | "touch" | "cpu";

export const SOURCE_LABEL: Record<InputSource, string> = {
  keyboard: "Tastiera",
  pad1: "Controller 1",
  pad2: "Controller 2",
  touch: "Touch",
  cpu: "CPU",
};

export type GameMode = "cpu" | "local";

export interface MatchSetup {
  mode: GameMode;
  difficulty: DifficultyId;
  p1: FighterId;
  p2: FighterId;
  arena: ArenaId;
}

export type FighterState =
  | "idle"
  | "walk"
  | "jump"
  | "crouch"
  | "guard"
  | "light"
  | "heavy"
  | "special"
  | "hitstun"
  | "ko";

export interface Fighter {
  index: 0 | 1;
  cfg: FighterConfig;
  x: number;
  /** Altezza dal suolo (0 = a terra, positivo = in aria) */
  y: number;
  vx: number;
  vy: number;
  /** Velocità di spinta residua */
  kb: number;
  facing: 1 | -1;
  hp: number;
  energy: number;
  state: FighterState;
  /** Tempo trascorso nello stato corrente */
  t: number;
  stunDur: number;
  /** L'attacco corrente ha già colpito / lanciato il proiettile */
  hitDone: boolean;
  attackCrouch: boolean;
  prev: InputState;
  animT: number;
  flash: number;
  /** Fermo immagine residuo dopo un impatto: il lottatore resta congelato */
  hitstop: number;
  /** Input premuti in anticipo e ancora validi */
  jumpBuf: number;
  atkBuf: "light" | "heavy" | "special";
  atkBufT: number;
  dashBuf: 1 | -1;
  dashBufT: number;
  /** Ultimo tocco laterale, per riconoscere il doppio tocco */
  tapDir: 1 | -1;
  tapT: number;
  /** Scatto: tempo residuo, direzione, attesa prima del prossimo */
  dashT: number;
  dashDir: 1 | -1;
  dashCd: number;
  airDashUsed: boolean;
  fastFall: boolean;
  /** Solo aspetto: squash-and-stretch (molla), passo, giro e scia */
  sq: number;
  sqV: number;
  stride: number;
  turn: number;
  trailT: number;
  trail: Ghost[];
  /** Solo aspetto: inclinazione del corpo (molla) e attesa tra due sbuffi di polvere */
  lean: number;
  leanV: number;
  dustT: number;
  /** Solo aspetto: parte alta che segue in ritardo (px, nello spazio del mondo) e velocità al passo precedente */
  sway: number;
  swayV: number;
  pvx: number;
  /** Solo aspetto: quanto il lottatore è abbassato, 0..1 */
  duck: number;
}

/** Sagoma lasciata dallo scatto. */
export interface Ghost {
  x: number;
  y: number;
  facing: 1 | -1;
  life: number;
}

export interface Projectile {
  owner: 0 | 1;
  x: number;
  y: number;
  vx: number;
  dmg: number;
  kb: number;
  color: string;
  dead: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  /** Sbuffo di polvere: cerchio morbido di questo raggio, senza gravità */
  dust?: number;
}

export interface Rect {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
}

export type MatchPhase = "intro" | "fight" | "ko" | "matchEnd";

export interface HudPlayer {
  name: string;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  specialCost: number;
  wins: number;
  source: InputSource;
  color: string;
}

export interface HudState {
  p1: HudPlayer;
  p2: HudPlayer;
  round: number;
  banner: string | null;
  paused: boolean;
  phase: MatchPhase;
  winner: 0 | 1 | null;
}
