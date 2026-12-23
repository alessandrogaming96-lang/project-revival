import { describe, expect, it } from "vitest";
import { FIGHTERS } from "@/config/fighters";
import { MOVEMENT } from "@/config/movement";
import { applyHit } from "@/engine/combat";
import { STEP } from "@/engine/constants";
import { createFighter, updateFighter } from "@/engine/fighter";
import { emptyInput, type Fighter, type InputState } from "@/engine/types";

const fx = { spawnProjectile: () => {}, sound: () => {} };

function setup(): [Fighter, Fighter] {
  const a = createFighter(0, FIGHTERS.zeus);
  const b = createFighter(1, FIGHTERS.poseidon);
  a.prev = emptyInput();
  return [a, b];
}

function run(a: Fighter, b: Fighter, inp: Partial<InputState>, seconds: number) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) updateFighter(a, b, { ...emptyInput(), ...inp }, STEP, fx);
}

function doubleTapRight(a: Fighter, b: Fighter) {
  run(a, b, { right: true }, STEP);
  run(a, b, {}, STEP);
  run(a, b, { right: true }, STEP);
}

describe("feeling di movimento", () => {
  it("accelera in fretta fino alla velocità di camminata e frena in poco spazio", () => {
    const [a, b] = setup();
    run(a, b, { right: true }, 0.1);
    expect(a.vx).toBe(FIGHTERS.zeus.moveSpeed);
    const x = a.x;
    run(a, b, {}, 0.1);
    expect(a.vx).toBe(0);
    expect(a.x - x).toBeLessThan(15);
  });

  it("in aria si può invertire la direzione", () => {
    const [a, b] = setup();
    run(a, b, { up: true, right: true }, STEP);
    run(a, b, { right: true }, 0.1);
    expect(a.vx).toBeGreaterThan(0);
    run(a, b, { left: true }, 0.2);
    expect(a.y).toBeGreaterThan(0);
    expect(a.vx).toBe(-FIGHTERS.zeus.moveSpeed * MOVEMENT.airSpeedFactor);
  });

  it("tenere Giù in discesa fa atterrare prima (fast-fall)", () => {
    const airTime = (down: boolean) => {
      const [a, b] = setup();
      run(a, b, { up: true }, STEP);
      let t = 0;
      while (a.y > 0 && t < 5) {
        run(a, b, { down: down && a.vy < 0 }, STEP);
        t += STEP;
      }
      return t;
    };
    expect(airTime(true)).toBeLessThan(airTime(false) - 0.1);
  });

  it("un salto premuto poco prima di atterrare parte all'atterraggio", () => {
    const [a, b] = setup();
    run(a, b, { up: true }, STEP);
    while (a.y > 12 || a.vy > 0) run(a, b, {}, STEP);
    expect(a.y).toBeGreaterThan(0);
    run(a, b, { up: true }, STEP);
    run(a, b, {}, 0.1);
    expect(a.y).toBeGreaterThan(0);
    expect(a.vy).toBeGreaterThan(0);
  });

  it("un attacco premuto durante un altro attacco parte appena il primo finisce", () => {
    const [a, b] = setup();
    b.x = 900;
    const tm = FIGHTERS.zeus.lightTiming;
    const total = tm.startup + tm.active + tm.recovery;
    run(a, b, { light: true }, STEP);
    expect(a.state).toBe("light");
    run(a, b, {}, total - 0.08);
    run(a, b, { heavy: true }, STEP);
    expect(a.state).toBe("light");
    run(a, b, {}, 0.1);
    expect(a.state).toBe("heavy");
  });

  it("il doppio tocco laterale fa uno scatto breve, poi serve aspettare il cooldown", () => {
    const [a, b] = setup();
    doubleTapRight(a, b);
    expect(a.dashT).toBeGreaterThan(0);
    expect(a.vx).toBe(MOVEMENT.dashSpeed);
    run(a, b, {}, MOVEMENT.dashTime + 0.1);
    expect(a.dashT).toBeLessThanOrEqual(0);
    expect(a.vx).toBe(0);
    doubleTapRight(a, b);
    run(a, b, {}, STEP * 2);
    expect(a.dashT).toBeLessThanOrEqual(0);
    run(a, b, {}, MOVEMENT.dashCooldown);
    doubleTapRight(a, b);
    expect(a.dashT).toBeGreaterThan(0);
  });

  it("invertendo la marcia il corpo si inclina all'indietro e solleva polvere, senza cambiare la fisica", () => {
    const [a, b] = setup();
    let puffs = 0;
    const withDust = { ...fx, dust: () => void puffs++ };
    const step = (inp: Partial<InputState>, seconds: number) => {
      for (let i = 0; i < Math.round(seconds / STEP); i++)
        updateFighter(a, b, { ...emptyInput(), ...inp }, STEP, withDust);
    };
    step({ right: true }, 0.3);
    expect(a.lean).toBeGreaterThan(0);
    expect(puffs).toBe(0);
    step({ left: true }, STEP * 3);
    expect(a.lean).toBeLessThan(0.1);
    expect(a.leanV).toBeLessThan(0);
    expect(puffs).toBeGreaterThan(0);
    // Stessa traiettoria di un lottatore senza effetti.
    const [c, d] = setup();
    run(c, d, { right: true }, 0.3);
    run(c, d, { left: true }, STEP * 3);
    expect(a.x).toBe(c.x);
    expect(a.vx).toBe(c.vx);
  });

  it("salto e atterraggio sollevano polvere", () => {
    const [a, b] = setup();
    const puffs: number[] = [];
    const withDust = { ...fx, dust: (_x: number, dir: number) => void puffs.push(dir) };
    updateFighter(a, b, { ...emptyInput(), up: true }, STEP, withDust);
    expect(puffs).toEqual([0]);
    while (a.y > 0) updateFighter(a, b, emptyInput(), STEP, withDust);
    expect(puffs).toEqual([0, 0]);
  });

  it("il fermo immagine congela il colpito senza cambiare danno e spinta", () => {
    const [a, b] = setup();
    const spec = { dmg: 10, kb: 300, stun: 0.2, heavy: false };
    applyHit(a, b, spec, a.x, { hit: () => {}, ko: () => {} });
    expect(b.hp).toBe(FIGHTERS.poseidon.maxHp - 10);
    expect(b.kb).toBe(300);
    const x = b.x;
    updateFighter(b, a, emptyInput(), STEP, fx);
    expect(b.x).toBe(x);
    run(b, a, {}, MOVEMENT.hitstopLight + STEP * 2);
    expect(b.x).toBeGreaterThan(x);
  });
});
