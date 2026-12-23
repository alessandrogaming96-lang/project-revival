import { describe, expect, it } from "vitest";
import { FIGHTERS } from "@/config/fighters";
import { SPRITE_HEIGHT } from "@/config/sprites";
import { STEP } from "@/engine/constants";
import { createFighter, updateFighter } from "@/engine/fighter";
import { deform, fighterPose, neutralRig } from "@/engine/rig";
import { emptyInput, type InputState } from "@/engine/types";

const fx = { spawnProjectile: () => {}, sound: () => {} };
const at = (rig: ReturnType<typeof neutralRig>, u: number, v: number) => {
  const out = { x: 0, y: 0 };
  deform(rig, u, v, out);
  return out;
};

describe("scheletro procedurale", () => {
  it("la posa neutra lascia l'immagine com'è", () => {
    expect(at(neutralRig(), 17, 120)).toEqual({ x: 17, y: 120 });
    expect(at(neutralRig(), -30, 0)).toEqual({ x: -30, y: 0 });
  });

  it("il giro è di 180°: parte specchiato, la testa si volta prima dei piedi", () => {
    const rig = neutralRig();
    rig.turn = 0;
    expect(at(rig, 20, 0).x).toBe(-20);
    expect(at(rig, 20, SPRITE_HEIGHT).x).toBe(-20);
    rig.turn = 0.5;
    expect(at(rig, 20, SPRITE_HEIGHT).x).toBeGreaterThan(at(rig, 20, 0).x);
    rig.turn = 1;
    expect(at(rig, 20, 0).x).toBe(20);
  });

  it("la schiena si piega dalla testa, i piedi restano dove sono", () => {
    const rig = neutralRig();
    rig.bend = 20;
    expect(at(rig, 0, 0)).toEqual({ x: 0, y: 0 });
    expect(at(rig, 0, SPRITE_HEIGHT).x).toBe(20);
  });

  it("camminando le gambe fanno la forbice senza cambiare la fisica", () => {
    const a = createFighter(0, FIGHTERS.zeus);
    const b = createFighter(1, FIGHTERS.poseidon);
    a.prev = emptyInput();
    const walk = (inp: Partial<InputState>, seconds: number) => {
      let min = 0;
      let max = 0;
      for (let i = 0; i < Math.round(seconds / STEP); i++) {
        updateFighter(a, b, { ...emptyInput(), ...inp }, STEP, fx);
        const s = fighterPose(a).rig.scissor;
        min = Math.min(min, s);
        max = Math.max(max, s);
      }
      return { min, max };
    };
    const x = a.x;
    const r = walk({ right: true }, 1);
    expect(r.max).toBeGreaterThan(0.8);
    expect(r.min).toBeLessThan(-0.8);
    expect(a.x - x).toBeCloseTo(FIGHTERS.zeus.moveSpeed, -2);
    walk({}, 0.3);
    expect(fighterPose(a).rig.scissor).toBe(0);
  });
});
