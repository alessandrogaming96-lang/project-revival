import type { AttackTiming, FighterConfig } from "@/config/fighters";
import { ANIM, MOVEMENT } from "@/config/movement";
import { BODY_HALF, CROUCH_H, GRAVITY, MAX_X, MIN_X, STAND_H } from "./constants";
import { emptyInput, type Fighter, type InputState, type Projectile, type Rect } from "./types";
import type { SfxName } from "./audio";

export interface FighterFx {
  spawnProjectile: (p: Projectile) => void;
  sound: (name: SfxName) => void;
  /** Sbuffo di polvere ai piedi: dir 0 = ai due lati, ±1 = verso quel lato. Solo aspetto. */
  dust?: (x: number, dir: 1 | 0 | -1, power: number) => void;
}

export function createFighter(index: 0 | 1, cfg: FighterConfig): Fighter {
  const f: Fighter = {
    index,
    cfg,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    kb: 0,
    facing: 1,
    hp: cfg.maxHp,
    energy: 0,
    state: "idle",
    t: 0,
    stunDur: 0,
    hitDone: false,
    attackCrouch: false,
    prev: emptyInput(),
    animT: 0,
    flash: 0,
    hitstop: 0,
    jumpBuf: 0,
    atkBuf: "light",
    atkBufT: 0,
    dashBuf: 1,
    dashBufT: 0,
    tapDir: 1,
    tapT: 0,
    dashT: 0,
    dashDir: 1,
    dashCd: 0,
    airDashUsed: false,
    fastFall: false,
    sq: 0,
    sqV: 0,
    stride: 0,
    turn: 1,
    trailT: 0,
    trail: [],
    lean: 0,
    leanV: 0,
    dustT: 0,
    sway: 0,
    swayV: 0,
    pvx: 0,
    duck: 0,
  };
  resetFighter(f);
  return f;
}

export function resetFighter(f: Fighter) {
  f.x = f.index === 0 ? 300 : 660;
  f.facing = f.index === 0 ? 1 : -1;
  f.y = 0;
  f.vx = 0;
  f.vy = 0;
  f.kb = 0;
  f.hp = f.cfg.maxHp;
  f.energy = 0;
  f.state = "idle";
  f.t = 0;
  f.hitDone = false;
  f.attackCrouch = false;
  f.flash = 0;
  f.hitstop = 0;
  f.dashT = 0;
  f.dashCd = 0;
  f.airDashUsed = false;
  f.fastFall = false;
  f.sq = 0;
  f.sqV = 0;
  f.turn = 1;
  f.trail = [];
  f.lean = 0;
  f.leanV = 0;
  f.dustT = 0;
  f.sway = 0;
  f.swayV = 0;
  f.pvx = 0;
  f.duck = 0;
  blockEdges(f);
}

/** Evita che un tasto già tenuto premuto venga letto come nuova pressione. */
export function blockEdges(f: Fighter) {
  f.prev = {
    left: true,
    right: true,
    up: true,
    down: true,
    guard: true,
    light: true,
    heavy: true,
    special: true,
  };
  f.jumpBuf = 0;
  f.atkBufT = 0;
  f.dashBufT = 0;
  f.tapT = 0;
}

export function isAttacking(f: Fighter): boolean {
  return f.state === "light" || f.state === "heavy" || f.state === "special";
}

export function attackTiming(f: Fighter): AttackTiming | null {
  if (f.state === "light") return f.cfg.lightTiming;
  if (f.state === "heavy") return f.cfg.heavyTiming;
  if (f.state === "special") return f.cfg.specialTiming;
  return null;
}

export type AttackPhase = "startup" | "active" | "recovery";

/** Fase corrente dell'attacco e avanzamento 0..1 al suo interno. */
export function attackPhase(f: Fighter): { phase: AttackPhase; k: number } | null {
  const tm = attackTiming(f);
  if (!tm) return null;
  if (f.t < tm.startup) return { phase: "startup", k: f.t / tm.startup };
  if (f.t < tm.startup + tm.active) return { phase: "active", k: (f.t - tm.startup) / tm.active };
  return { phase: "recovery", k: Math.min(1, (f.t - tm.startup - tm.active) / tm.recovery) };
}

export function isCrouching(f: Fighter): boolean {
  return f.state === "crouch" || (isAttacking(f) && f.attackCrouch);
}

export function hurtbox(f: Fighter): Rect {
  const h = isCrouching(f) ? CROUCH_H : STAND_H;
  return { x1: f.x - BODY_HALF, x2: f.x + BODY_HALF, y1: f.y, y2: f.y + h };
}

/** Area che colpisce in questo istante, se l'attacco è nella fase attiva. */
export function hitbox(f: Fighter): Rect | null {
  const ph = attackPhase(f);
  if (!ph || ph.phase !== "active") return null;
  if (f.state === "special" && f.cfg.specialType !== "surge") return null;
  const near = f.x + f.facing * (BODY_HALF - 6);
  const far = f.x + f.facing * (BODY_HALF + f.cfg.reach);
  let y1 = 70;
  let y2 = 122;
  if (f.state === "heavy") {
    y1 = 40;
    y2 = 135;
  }
  if (f.state === "special") {
    y1 = 5;
    y2 = 100;
  } else if (f.attackCrouch) {
    y1 = 20;
    y2 = 66;
  }
  return { x1: Math.min(near, far), x2: Math.max(near, far), y1: f.y + y1, y2: f.y + y2 };
}

function startAttack(f: Fighter, kind: "light" | "heavy" | "special", crouch: boolean) {
  f.state = kind;
  f.t = 0;
  f.hitDone = false;
  f.attackCrouch = crouch && f.y <= 0;
}

const approach = (v: number, target: number, maxDelta: number) =>
  v < target ? Math.min(target, v + maxDelta) : Math.max(target, v - maxDelta);

function face(f: Fighter, d: 1 | -1) {
  if (f.facing === d) return;
  f.facing = d;
  f.turn = 0;
}

/** Memorizza salto, attacco e doppio tocco premuti in questo passo, anche se non eseguibili subito. */
function recordInput(f: Fighter, inp: InputState, dt: number) {
  const pressed = (k: keyof InputState) => inp[k] && !f.prev[k];
  f.jumpBuf = Math.max(0, f.jumpBuf - dt);
  f.atkBufT = Math.max(0, f.atkBufT - dt);
  f.dashBufT = Math.max(0, f.dashBufT - dt);
  f.tapT = Math.max(0, f.tapT - dt);
  if (pressed("up")) f.jumpBuf = MOVEMENT.jumpBuffer;
  const atk = pressed("special")
    ? "special"
    : pressed("heavy")
      ? "heavy"
      : pressed("light")
        ? "light"
        : null;
  if (atk) {
    f.atkBuf = atk;
    f.atkBufT = MOVEMENT.attackBuffer;
  }
  for (const d of [-1, 1] as const) {
    if (!pressed(d === 1 ? "right" : "left")) continue;
    if (f.tapDir === d && f.tapT > 0) {
      f.dashBuf = d;
      f.dashBufT = MOVEMENT.dashBuffer;
      f.tapT = 0;
    } else {
      f.tapDir = d;
      f.tapT = MOVEMENT.doubleTapWindow;
    }
  }
}

export function updateFighter(
  f: Fighter,
  opp: Fighter,
  inp: InputState,
  dt: number,
  fx: FighterFx,
) {
  const cfg = f.cfg;
  const M = MOVEMENT;
  recordInput(f, inp, dt);
  if (f.trail.length > 0) {
    for (const g of f.trail) g.life -= dt / ANIM.trailLife;
    f.trail = f.trail.filter((g) => g.life > 0);
  }

  // Fermo immagine: tutto resta congelato, ma gli input premuti vengono ricordati.
  if (f.hitstop > 0) {
    f.hitstop = Math.max(0, f.hitstop - dt);
    f.prev = { ...inp };
    return;
  }

  f.animT += dt;
  f.flash = Math.max(0, f.flash - dt);
  f.t += dt;
  f.dashCd = Math.max(0, f.dashCd - dt);
  f.turn = Math.min(1, f.turn + dt / ANIM.turnTime);
  f.sqV += (-ANIM.squashStiffness * f.sq - ANIM.squashDamping * f.sqV) * dt;
  f.sq += f.sqV * dt;
  f.dustT = Math.max(0, f.dustT - dt);
  // Inclinazione verso cui tende il corpo in questo passo (solo aspetto).
  let leanTarget = 0;
  const grounded = f.y <= 0;
  const toOpp: 1 | -1 = opp.x >= f.x ? 1 : -1;

  if (f.state !== "ko") {
    f.energy = Math.min(cfg.maxEnergy, f.energy + cfg.energyPerSecond * dt);
  }

  if (f.state === "ko") {
    f.dashT = 0;
    if (grounded) f.vx = 0;
  } else if (f.state === "hitstun") {
    f.dashT = 0;
    f.fastFall = false;
    f.vx = 0;
    if (f.t >= f.stunDur) {
      f.state = grounded ? "idle" : "jump";
      f.t = 0;
    }
  } else if (isAttacking(f)) {
    const tm = attackTiming(f);
    const ph = attackPhase(f);
    f.dashT = 0;
    if (grounded) f.vx = 0;
    if (f.state === "special" && tm && ph) {
      if (cfg.specialType === "bolt" && ph.phase !== "startup" && !f.hitDone) {
        f.hitDone = true;
        fx.spawnProjectile({
          owner: f.index,
          x: f.x + f.facing * 44,
          y: f.y + 108,
          vx: f.facing * cfg.specialSpeed,
          dmg: cfg.specialDmg,
          kb: cfg.specialKnockback,
          color: cfg.auraColor,
          dead: false,
        });
      }
      if (cfg.specialType === "surge") {
        f.vx = ph.phase === "active" ? f.facing * cfg.specialSpeed : 0;
      }
    }
    if (tm && f.t >= tm.startup + tm.active + tm.recovery) {
      f.state = grounded ? "idle" : "jump";
      f.t = 0;
      f.vx = 0;
      f.attackCrouch = false;
    }
  } else {
    const dir = ((inp.right ? 1 : 0) - (inp.left ? 1 : 0)) as 1 | 0 | -1;
    let atk = f.atkBufT > 0 ? f.atkBuf : null;
    if (atk === "special" && f.energy < cfg.specialCost) {
      atk = null;
      f.atkBufT = 0;
    }
    if (atk) {
      // Un attacco parte sempre rivolto verso l'avversario.
      face(f, toOpp);
      f.atkBufT = 0;
      f.dashT = 0;
      if (atk === "special") {
        f.energy -= cfg.specialCost;
        fx.sound("special");
      }
      startAttack(f, atk, atk !== "special" && inp.down);
    } else if (grounded && inp.guard) {
      face(f, toOpp);
      f.state = "guard";
      f.vx = 0;
      f.dashT = 0;
    } else if (grounded && inp.down) {
      face(f, toOpp);
      f.state = "crouch";
      f.vx = 0;
      f.dashT = 0;
    } else {
      if (f.dashBufT > 0 && f.dashCd <= 0 && f.dashT <= 0 && (grounded || !f.airDashUsed)) {
        f.dashBufT = 0;
        f.dashT = M.dashTime;
        f.dashDir = f.dashBuf;
        f.dashCd = M.dashCooldown;
        f.trailT = 0;
        if (grounded) fx.dust?.(f.x, f.dashDir === 1 ? -1 : 1, 1);
        if (!grounded) {
          f.airDashUsed = true;
          f.vy = 0;
        }
      }
      const dashing = f.dashT > 0;
      if (dashing) {
        f.dashT -= dt;
        // A fine scatto si torna subito alla velocità di camminata: niente scivolata lunga.
        f.vx = f.dashDir * (f.dashT > 0 ? M.dashSpeed : Math.min(M.dashSpeed, cfg.moveSpeed));
        face(f, f.dashDir);
        leanTarget = ANIM.dashTilt;
        f.trailT -= dt;
        if (f.trailT <= 0) {
          f.trailT = ANIM.trailEvery;
          f.trail.push({ x: f.x, y: f.y, facing: f.facing, life: 1 });
        }
      }
      if (grounded && f.jumpBuf > 0) {
        f.jumpBuf = 0;
        f.dashT = 0;
        f.vy = cfg.jumpForce;
        f.state = "jump";
        f.sq = ANIM.jumpStretch;
        f.sqV = 0;
        if (dir !== 0) face(f, dir);
        fx.sound("jump");
        fx.dust?.(f.x, 0, 0.6);
      } else if (dashing) {
        f.state = grounded ? "walk" : "jump";
      } else if (grounded) {
        const rate = dir === 0 ? M.groundBrake : f.vx * dir < 0 ? M.groundTurn : M.groundAccel;
        const skid = dir !== 0 && f.vx * dir < -ANIM.skidMinSpeed;
        if (skid && f.dustT <= 0) {
          f.dustT = ANIM.dustEvery;
          fx.dust?.(f.x, f.vx > 0 ? 1 : -1, 0.7);
        }
        f.vx = approach(f.vx, dir * cfg.moveSpeed, rate * dt);
        f.state = dir !== 0 ? "walk" : "idle";
        f.stride += Math.abs(f.vx) * dt * ANIM.strideRate;
        face(f, dir !== 0 ? dir : toOpp);
        const run = (f.vx * f.facing) / cfg.moveSpeed;
        if (skid) leanTarget = -ANIM.skidLean;
        else if (dir === 0) leanTarget = -ANIM.brakeLean * run;
        else {
          const pushing = Math.abs(f.vx) < cfg.moveSpeed * 0.95;
          leanTarget = ANIM.runLean * run + (pushing ? ANIM.accelLean : 0);
        }
      } else {
        const max = cfg.moveSpeed * M.airSpeedFactor;
        const over = dir !== 0 && f.vx * dir > max;
        const rate = dir === 0 || over ? M.airDrag : M.airAccel;
        f.vx = approach(f.vx, dir * max, rate * dt);
        f.state = "jump";
        face(f, dir !== 0 ? dir : toOpp);
        // In aria il corpo segue la traiettoria: indietro in salita, in avanti in picchiata.
        const run = Math.max(-1.5, Math.min(1.5, (f.vx * f.facing) / cfg.moveSpeed));
        const dive = Math.max(-1, Math.min(1, -f.vy / ANIM.airPitchSpeed));
        leanTarget =
          ANIM.airTilt * run +
          ANIM.airPitch * dive * (0.35 + 0.65 * Math.min(1, Math.abs(run))) * (run < 0 ? -1 : 1);
        if (inp.down && !f.fastFall && f.vy < M.fastFallMinVy) {
          f.fastFall = true;
          f.vy = Math.min(f.vy, -M.fastFallSpeed);
        }
      }
    }
  }

  f.leanV += (ANIM.leanStiffness * (leanTarget - f.lean) - ANIM.leanDamping * f.leanV) * dt;
  f.lean += f.leanV * dt;
  // Testa, capelli e mantello seguono in ritardo ogni cambio di velocità (solo aspetto).
  const v = f.vx + f.kb;
  f.swayV -= (v - f.pvx) * ANIM.swayGain;
  f.pvx = v;
  f.swayV += (-ANIM.swayStiffness * f.sway - ANIM.swayDamping * f.swayV) * dt;
  f.sway = Math.max(-ANIM.swayMax, Math.min(ANIM.swayMax, f.sway + f.swayV * dt));
  const duckTarget = isCrouching(f) ? 1 : f.state === "guard" ? ANIM.guardDuck : 0;
  f.duck = approach(f.duck, duckTarget, dt / ANIM.duckTime);

  // Fisica
  f.x += (f.vx + f.kb) * dt;
  f.kb -= f.kb * Math.min(1, 9 * dt);
  if (Math.abs(f.kb) < 4) f.kb = 0;
  if (f.y > 0 || f.vy > 0) {
    const g = f.dashT > 0 ? M.dashGravity : f.fastFall ? M.fastFallGravity : 1;
    f.vy -= GRAVITY * g * dt;
    if (f.fastFall) f.vy = Math.max(f.vy, -M.fastFallMaxSpeed);
    const impact = Math.abs(f.vy);
    f.y += f.vy * dt;
    if (f.y <= 0) {
      f.y = 0;
      f.vy = 0;
      f.fastFall = false;
      f.airDashUsed = false;
      if (f.state !== "ko") {
        f.sq = -Math.min(
          ANIM.landSquashMax,
          ANIM.landSquashBase + impact * ANIM.landSquashPerSpeed,
        );
        f.sqV = 0;
      }
      if (impact > ANIM.landDustSpeed) fx.dust?.(f.x, 0, Math.min(1, impact / 1400));
      if (f.state === "jump") f.state = "idle";
    }
  }
  if (f.x < MIN_X) f.x = MIN_X;
  if (f.x > MAX_X) f.x = MAX_X;
  f.prev = { ...inp };
}

/** Impedisce ai due corpi di sovrapporsi quando sono alla stessa altezza. */
export function pushApart(a: Fighter, b: Fighter) {
  if (a.state === "ko" || b.state === "ko") return;
  if (Math.abs(a.y - b.y) > 70) return;
  const min = BODY_HALF * 2 + 4;
  const dx = b.x - a.x;
  const dist = Math.abs(dx);
  if (dist >= min) return;
  const push = (min - dist) / 2;
  const dir = dx >= 0 ? 1 : -1;
  a.x = Math.min(MAX_X, Math.max(MIN_X, a.x - dir * push));
  b.x = Math.min(MAX_X, Math.max(MIN_X, b.x + dir * push));
  // Se uno dei due è contro il bordo, l'altro assorbe tutta la correzione.
  const d2 = Math.abs(b.x - a.x);
  if (d2 < min) {
    const rest = min - d2;
    if (a.x <= MIN_X || a.x >= MAX_X) b.x += dir * rest;
    else a.x -= dir * rest;
  }
}
