import { describe, expect, it } from "vitest";
import { FIGHTERS } from "@/config/fighters";
import { applyHit } from "@/engine/combat";
import { createFighter } from "@/engine/fighter";
import { computeDamage, matchWinner, roundWinner } from "@/engine/rules";

describe("regole dell'incontro", () => {
  it("al meglio dei 3: vince chi arriva per primo a 2 round", () => {
    expect(matchWinner([1, 1])).toBeNull();
    expect(matchWinner([1, 0])).toBeNull();
    expect(matchWinner([2, 1])).toBe(0);
    expect(matchWinner([0, 2])).toBe(1);
  });

  it("il round finisce con il KO (HP <= 0) di un lottatore", () => {
    expect(roundWinner(40, 12)).toBeNull();
    expect(roundWinner(40, 0)).toBe(0);
    expect(roundWinner(0, 3)).toBe(1);
  });

  it("la parata riduce il danno secondo guardMitigation della config", () => {
    expect(computeDamage(20, false, 0.75)).toBe(20);
    expect(computeDamage(20, true, 0.75)).toBe(5);
  });

  it("un colpo parato toglie meno vita di uno subito", () => {
    const fx = { hit: () => {}, ko: () => {} };
    const zeus = createFighter(0, FIGHTERS.zeus);
    const pos = createFighter(1, FIGHTERS.poseidon);
    const spec = { dmg: 10, kb: 100, stun: 0.2, heavy: false };
    applyHit(zeus, pos, spec, zeus.x, fx);
    expect(pos.hp).toBe(FIGHTERS.poseidon.maxHp - 10);
    pos.hp = FIGHTERS.poseidon.maxHp;
    pos.state = "guard";
    applyHit(zeus, pos, spec, zeus.x, fx);
    expect(pos.hp).toBeCloseTo(FIGHTERS.poseidon.maxHp - 10 * (1 - FIGHTERS.poseidon.guardMitigation));
  });

  it("la speciale costa energia e Poseidone è più resistente di Zeus", () => {
    expect(FIGHTERS.poseidon.maxHp).toBeGreaterThan(FIGHTERS.zeus.maxHp);
    expect(FIGHTERS.poseidon.guardMitigation).toBeGreaterThan(FIGHTERS.zeus.guardMitigation);
    expect(FIGHTERS.poseidon.heavyDmg).toBeGreaterThan(FIGHTERS.zeus.heavyDmg);
    expect(FIGHTERS.poseidon.reach).toBeGreaterThan(FIGHTERS.zeus.reach);
  });
});
