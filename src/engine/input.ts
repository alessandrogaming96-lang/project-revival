import { KEYS_P1, KEYS_P2, PAD, PAUSE_KEYS, type ActionKey } from "@/config/controls";
import { emptyInput, type InputSource, type InputState } from "./types";

const ACTIONS: ActionKey[] = ["left", "right", "up", "down", "light", "heavy", "special", "guard"];

function padButton(gp: Gamepad, i: number): boolean {
  const b = gp.buttons[i];
  return !!b && (b.pressed || b.value > 0.5);
}

function anyButton(gp: Gamepad, list: readonly number[]): boolean {
  for (const i of list) if (padButton(gp, i)) return true;
  return false;
}

/** Controller connessi, letti direttamente da navigator.getGamepads(). */
export function readPads(): Gamepad[] {
  if (typeof navigator === "undefined" || !navigator.getGamepads) return [];
  const out: Gamepad[] = [];
  for (const gp of navigator.getGamepads()) if (gp && gp.connected) out.push(gp);
  return out.sort((a, b) => a.index - b.index);
}

export function readPadInput(gp: Gamepad): InputState {
  const ax = gp.axes[0] ?? 0;
  const ay = gp.axes[1] ?? 0;
  return {
    left: ax < -PAD.deadzone || padButton(gp, PAD.dpadLeft),
    right: ax > PAD.deadzone || padButton(gp, PAD.dpadRight),
    up: ay < -PAD.verticalThreshold || padButton(gp, PAD.dpadUp),
    down: ay > PAD.verticalThreshold || padButton(gp, PAD.dpadDown),
    light: anyButton(gp, PAD.light),
    heavy: anyButton(gp, PAD.heavy),
    special: anyButton(gp, PAD.special),
    guard: anyButton(gp, PAD.guard),
  };
}

/** Lettura aggregata di tutti i controller per la navigazione nei menu. */
export function readMenuPads(): { dx: number; dy: number; confirm: boolean; back: boolean } {
  let dx = 0;
  let dy = 0;
  let confirm = false;
  let back = false;
  for (const gp of readPads()) {
    const s = readPadInput(gp);
    if (s.left) dx = -1;
    if (s.right) dx = 1;
    if (s.up) dy = -1;
    if (s.down) dy = 1;
    if (anyButton(gp, PAD.confirm)) confirm = true;
    if (anyButton(gp, PAD.back)) back = true;
  }
  return { dx, dy, confirm, back };
}

function isActive(s: InputState): boolean {
  return s.left || s.right || s.up || s.down || s.light || s.heavy || s.special || s.guard;
}

function merge(into: InputState, s: InputState) {
  for (const a of ACTIONS) if (s[a]) into[a] = true;
}

export interface PlayerRead {
  state: InputState;
  /** Sorgente che ha prodotto input in questo frame, se c'è */
  source: InputSource | null;
}

/**
 * Gestore unico degli input: tastiera a eventi, controller letti a ogni frame.
 * Ogni giocatore somma la propria tastiera e il proprio controller, senza esclusioni.
 */
class InputManager {
  private keys = new Set<string>();
  /** Tasti premuti dall'ultimo passo di simulazione: così un tocco più breve di un frame non va perso. */
  private taps = new Set<string>();
  private pausePending = false;
  private refs = 0;
  private pads: Gamepad[] = [];
  private prevPause = false;
  /** Vero solo nel frame in cui viene premuta la pausa */
  pauseEdge = false;
  /** Inverte l'assegnazione dei controller tra P1 e P2 */
  swapped = false;
  touch: InputState = emptyInput();

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys.add(e.code);
    this.taps.add(e.code);
    if (!e.repeat && PAUSE_KEYS.includes(e.code)) this.pausePending = true;
    if (e.code.startsWith("Arrow")) e.preventDefault();
  };
  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };
  private onBlur = () => {
    this.keys.clear();
    this.taps.clear();
  };

  attach() {
    if (this.refs++ > 0) return;
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
  }

  detach() {
    if (--this.refs > 0) return;
    this.refs = 0;
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
    this.keys.clear();
    this.taps.clear();
    this.pausePending = false;
    this.touch = emptyInput();
  }

  /** Da chiamare una volta per frame dal game loop. */
  poll() {
    this.pads = readPads();
    let p = false;
    for (const gp of this.pads) if (anyButton(gp, PAD.pause)) p = true;
    this.pauseEdge = this.pausePending || (p && !this.prevPause);
    this.pausePending = false;
    this.prevPause = p;
  }

  /** Da chiamare dopo che la simulazione ha letto gli input almeno una volta. */
  consumeTaps() {
    this.taps.clear();
  }

  private keyboard(map: Record<ActionKey, string>): InputState {
    const s = emptyInput();
    for (const a of ACTIONS) s[a] = this.keys.has(map[a]) || this.taps.has(map[a]);
    return s;
  }

  /** Controller assegnato a un giocatore: 1 pad → P1, 2 pad → P1 e P2 (invertibile). */
  padFor(player: 0 | 1): { pad: Gamepad; source: InputSource } | null {
    const slot = this.swapped ? 1 - player : player;
    const pad = this.pads[slot];
    if (!pad) return null;
    return { pad, source: slot === 0 ? "pad1" : "pad2" };
  }

  /**
   * Input di un giocatore. `solo` = 1P vs CPU: il giocatore può usare
   * entrambe le mappature di tastiera e qualunque controller.
   */
  player(player: 0 | 1, solo: boolean): PlayerRead {
    const state = emptyInput();
    let source: InputSource | null = null;
    const add = (s: InputState, src: InputSource) => {
      if (!isActive(s)) return;
      merge(state, s);
      if (!source) source = src;
    };
    if (solo) {
      this.pads.forEach((pad, i) => add(readPadInput(pad), i === 0 ? "pad1" : "pad2"));
      add(this.keyboard(KEYS_P1), "keyboard");
      add(this.keyboard(KEYS_P2), "keyboard");
      add(this.touch, "touch");
    } else {
      const assigned = this.padFor(player);
      if (assigned) add(readPadInput(assigned.pad), assigned.source);
      add(this.keyboard(player === 0 ? KEYS_P1 : KEYS_P2), "keyboard");
      if (player === 0) add(this.touch, "touch");
    }
    return { state, source };
  }

  /** Sorgente predefinita mostrata prima di qualunque input. */
  defaultSource(player: 0 | 1, solo: boolean): InputSource {
    this.pads = readPads();
    if (solo) return this.pads.length > 0 ? "pad1" : "keyboard";
    return this.padFor(player)?.source ?? "keyboard";
  }
}

export const input = new InputManager();
