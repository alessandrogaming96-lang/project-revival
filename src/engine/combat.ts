import { MOVEMENT } from "@/config/movement";
import { hitbox, hurtbox } from "./fighter";
import { computeDamage } from "./rules";
import type { Fighter, Projectile, Rect } from "./types";

export interface CombatFx {
  hit: (x: number, y: number, heavy: boolean, blocked: boolean, color: string) => void;
  ko: () => void;
}

export function overlaps(a: Rect, b: Rect): boolean {
  return a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
}

interface HitSpec {
  dmg: number;
  kb: number;
  stun: number;
  heavy: boolean;
}

function attackSpec(a: Fighter): HitSpec {
  const c = a.cfg;
  if (a.state === "heavy") return { dmg: c.heavyDmg, kb: c.heavyKnockback, stun: 0.4, heavy: true };
  if (a.state === "special")
    return { dmg: c.specialDmg, kb: c.specialKnockback, stun: 0.5, heavy: true };
  return { dmg: c.lightDmg, kb: c.lightKnockback, stun: 0.22, heavy: false };
}

/**
 * Applica un colpo al difensore. `fromX` è la posizione da cui arriva il colpo.
 * Restituisce la durata del fermo immagine dell'impatto (0 se il colpo non conta).
 */
export function applyHit(
  attacker: Fighter,
  d: Fighter,
  spec: HitSpec,
  fromX: number,
  fx: CombatFx,
): number {
  if (d.state === "ko") return 0;
  const dir = d.x >= fromX ? 1 : -1;
  const facingHit = (fromX - d.x) * d.facing >= 0;
  const guarding = d.state === "guard" && facingHit;
  const dmg = computeDamage(spec.dmg, guarding, d.cfg.guardMitigation);
  d.hp = Math.max(0, d.hp - dmg);
  attacker.energy = Math.min(
    attacker.cfg.maxEnergy,
    attacker.energy + dmg * attacker.cfg.energyPerDamage,
  );
  d.energy = Math.min(d.cfg.maxEnergy, d.energy + dmg * 0.5);
  const hb = hurtbox(d);
  fx.hit(d.x - dir * 14, (hb.y1 + hb.y2) / 2 + 20, spec.heavy, guarding, attacker.cfg.auraColor);

  if (d.hp <= 0) {
    d.state = "ko";
    d.t = 0;
    d.vy = 430;
    d.y = Math.max(d.y, 1);
    d.kb = dir * 420;
    d.vx = 0;
    d.flash = 0.3;
    d.hitstop = MOVEMENT.hitstopKo;
    fx.ko();
    return d.hitstop;
  }
  if (guarding) {
    d.kb = dir * spec.kb * 0.35;
    d.hitstop = MOVEMENT.hitstopBlocked;
    return d.hitstop;
  }
  d.state = "hitstun";
  d.t = 0;
  d.stunDur = spec.stun;
  d.kb = dir * spec.kb;
  d.flash = 0.18;
  d.attackCrouch = false;
  if (spec.heavy && d.y <= 0) {
    d.vy = 260;
    d.y = 1;
  }
  d.hitstop = spec.heavy ? MOVEMENT.hitstopHeavy : MOVEMENT.hitstopLight;
  return d.hitstop;
}

export function resolveCombat(fighters: [Fighter, Fighter], projectiles: Projectile[], fx: CombatFx) {
  // Si calcolano prima entrambi i colpi, così un doppio colpo nello stesso frame vale per tutti e due.
  const pending: { a: Fighter; d: Fighter; spec: HitSpec }[] = [];
  const pairs: [Fighter, Fighter][] = [
    [fighters[0], fighters[1]],
    [fighters[1], fighters[0]],
  ];
  for (const [a, d] of pairs) {
    if (a.hitDone || d.state === "ko") continue;
    const hb = hitbox(a);
    if (hb && overlaps(hb, hurtbox(d))) {
      a.hitDone = true;
      pending.push({ a, d, spec: attackSpec(a) });
    }
  }
  for (const h of pending) {
    // Nei colpi ravvicinati anche chi attacca si ferma per lo stesso istante.
    const stop = applyHit(h.a, h.d, h.spec, h.a.x, fx);
    h.a.hitstop = Math.max(h.a.hitstop, stop);
  }

  for (const p of projectiles) {
    if (p.dead) continue;
    const d = fighters[p.owner === 0 ? 1 : 0];
    const a = fighters[p.owner];
    const rect: Rect = { x1: p.x - 26, x2: p.x + 26, y1: p.y - 12, y2: p.y + 12 };
    if (d.state !== "ko" && overlaps(rect, hurtbox(d))) {
      p.dead = true;
      applyHit(a, d, { dmg: p.dmg, kb: p.kb, stun: 0.35, heavy: true }, p.x - Math.sign(p.vx) * 30, fx);
    }
  }
}
