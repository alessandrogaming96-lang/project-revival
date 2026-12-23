// Scheletro procedurale dei lottatori. Trasforma lo stato di gioco in una posa (schiena,
// gambe, giro) e la posa in una deformazione dell'immagine. Solo aspetto: funzioni pure che
// non toccano posizione, hitbox o tempi.

import { ANIM, RIG } from "@/config/movement";
import { SPRITE_HEIGHT } from "@/config/sprites";
import { attackPhase } from "./fighter";
import type { Fighter } from "./types";

export interface RigPose {
  /** Curva della schiena: spostamento della testa in avanti (px) */
  bend: number;
  /** Parte alta che segue in ritardo (px alla testa, in avanti) */
  sway: number;
  /** Spinta delle spalle in avanti (px) */
  reach: number;
  /** Gambe a forbice: 1 = aperte, -1 = chiuse */
  scissor: number;
  /** Sollevamento del piede avanti e di quello dietro (px) */
  liftFront: number;
  liftBack: number;
  /** Gambe raccolte (positivo) o distese (negativo) */
  tuck: number;
  /** Accovacciata 0..1 */
  crouch: number;
  /** Respiro -1..1 */
  breath: number;
  /** Avanzamento del giro di 180°: 0 = appena iniziato, 1 = concluso */
  turn: number;
}

export interface FighterPose {
  rig: RigPose;
  dx: number;
  lift: number;
  rot: number;
  sx: number;
  sy: number;
  glow: number;
}

export const neutralRig = (): RigPose => ({
  bend: 0,
  sway: 0,
  reach: 0,
  scissor: 0,
  liftFront: 0,
  liftBack: 0,
  tuck: 0,
  crouch: 0,
  breath: 0,
  turn: 1,
});

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (v: number) => {
  const x = clamp(v, 0, 1);
  return x * x * (3 - 2 * x);
};

/**
 * Sposta un punto del corpo secondo la posa. u = px in avanti dal centro del corpo,
 * v = px sopra i piedi. Scrive in out la nuova posizione, nelle stesse unità.
 */
export function deform(p: RigPose, u: number, v: number, out: { x: number; y: number }) {
  const R = RIG;
  const h = Math.max(0, v / SPRITE_HEIGHT);
  const legs = smooth(1 - h / R.hip);
  const upper = smooth((h - R.hip * 0.5) / (R.chest - R.hip * 0.5));
  const side = clamp(u / R.legSpan, -1, 1);
  let x = u;
  let y = v;

  // Accovacciata: le ginocchia cedono, il busto scende quasi intero.
  if (p.crouch !== 0) {
    const kneel = Math.min(1, h / R.hip);
    const knee = Math.sin(Math.PI * kneel);
    y -= p.crouch * (R.crouchDrop * kneel + R.crouchTorso * Math.max(0, v - R.hip * SPRITE_HEIGHT));
    x += p.crouch * knee * (u * R.crouchSpread + R.kneeFwd);
  }

  // Gambe: forbice del passo, piede sollevato, raccolta in aria.
  x += side * p.scissor * R.stride * legs;
  y += legs * (p.tuck * R.tuck + (side > 0 ? side * p.liftFront : -side * p.liftBack));

  // Schiena: curva che cresce verso la testa, con la parte alta in ritardo.
  const hc = Math.min(h, R.maxH);
  const c = hc * hc;
  x += p.bend * c + p.sway * c * hc + p.reach * upper;
  y -= Math.abs(p.bend) * R.bendDrop * c;
  y += p.breath * R.breath * upper;

  // Giro: la testa si volta prima, i piedi seguono.
  if (p.turn < 1) {
    const q = clamp(p.turn * (1 + R.twist) - R.twist * (1 - Math.min(1, h)), 0, 1);
    x *= -Math.cos(Math.PI * q);
  }
  out.x = x;
  out.y = y;
}

/** Posa del lottatore in questo istante, ricavata dal suo stato. */
export function fighterPose(f: Fighter): FighterPose {
  const A = ANIM;
  const R = RIG;
  const st = f.state;
  const rig = neutralRig();
  const m: FighterPose = { rig, dx: 0, lift: 0, rot: 0, sx: 1, sy: 1, glow: 0 };
  if (st === "ko") return m;

  rig.turn = f.turn;
  rig.bend = f.lean * R.leanBend;
  rig.sway = f.sway * f.facing;
  rig.crouch = f.duck + Math.max(0, -f.sq) * R.landKnee;
  m.rot = f.lean * R.leanRot;
  m.sx = 1 - f.sq * 0.3;
  m.sy = 1 + f.sq * 0.5;

  const atk = attackPhase(f);
  const jitter = f.hitstop > 0 ? Math.sin(f.hitstop * 900) * A.hitstopJitter : 0;

  if (st === "hitstun") {
    // La testa scatta nel verso della spinta ricevuta, i piedi restano piantati.
    const way = f.kb * f.facing > 0 ? 1 : -1;
    const fade = 1 - 0.6 * Math.min(1, f.t / Math.max(0.01, f.stunDur));
    rig.bend = way * (R.hitBend + Math.min(R.hitBendMax, Math.abs(f.kb) * R.hitBendPerKb)) * fade;
    rig.sway *= 0.3;
    rig.crouch += 0.12 * fade;
    m.rot = way * 0.06;
    m.dx = jitter;
  } else if (atk) {
    const heavy = st !== "light";
    const wind = heavy ? R.windHeavy : R.windLight;
    const thrust = heavy ? R.thrustHeavy : R.thrustLight;
    const dip = heavy ? R.heavyDip : 0;
    if (atk.phase === "startup") {
      const e = Math.sin((atk.k * Math.PI) / 2);
      rig.bend -= wind * e;
      rig.reach = -R.reach * 0.5 * e;
      rig.crouch += dip * 0.5 * e;
      m.dx = -A.telegraphPull * 0.5 * e;
      m.glow = A.telegraphGlow * Math.sin(atk.k * Math.PI);
    } else {
      const e = atk.phase === "active" ? Math.min(1, atk.k * 3) : (1 - atk.k) * (1 - atk.k);
      const from = atk.phase === "active" ? -wind : 0;
      rig.bend += lerp(from, thrust, e);
      rig.reach = lerp(atk.phase === "active" ? -R.reach * 0.5 : 0, R.reach, e);
      rig.scissor = 0.7 * e;
      rig.crouch += dip * e;
      m.dx = A.strikeLunge * 0.6 * e;
    }
    m.dx += jitter * 0.5;
  } else if (f.dashT > 0) {
    rig.bend += R.dashBend;
    rig.scissor = 1;
    rig.liftBack = R.stepLift;
    m.sx *= 1.06;
    m.sy *= 0.95;
  } else if (f.y > 0) {
    const rise = clamp(f.vy / f.cfg.jumpForce, -1, 1);
    rig.tuck = rise > 0 ? rise * R.tuckRise : rise * R.tuckFall;
    rig.scissor = 0.3 + (rise < 0 ? -rise * 0.5 : 0);
    const v = Math.min(f.fastFall ? A.diveStretch : 0.09, Math.abs(f.vy) / 2600) * 0.5;
    m.sx *= 1 - v * 0.6;
    m.sy *= 1 + v;
  } else {
    // A terra: il passo sfuma nella posa da fermo man mano che si rallenta.
    const w = Math.min(1, Math.abs(f.vx) / f.cfg.moveSpeed);
    const calm = 1 - w;
    const s = Math.sin(f.stride);
    const c = Math.cos(f.stride);
    rig.scissor = s * w;
    rig.liftFront = Math.max(0, c) * R.stepLift * w;
    rig.liftBack = Math.max(0, -c) * R.stepLift * w;
    rig.bend += s * R.walkCounter * w;
    m.lift = Math.abs(s) * A.walkBob * w;
    rig.breath = Math.sin(f.animT * A.breathSpeed) * calm;
    rig.sway += Math.sin(f.animT * A.breathSpeed * 0.5) * R.idleSway * calm;
    if (st === "idle") {
      rig.crouch += R.idleBounce * calm * (0.5 + 0.5 * Math.sin(f.animT * R.idleBounceSpeed));
    } else if (st === "guard") {
      rig.bend -= R.guardBend * Math.min(1, f.duck / A.guardDuck);
    }
  }
  return m;
}
