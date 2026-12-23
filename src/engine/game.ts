import { DIFFICULTIES } from "@/config/difficulty";
import { FIGHTERS } from "@/config/fighters";
import { ANIM } from "@/config/movement";
import { aiInput, createAi, type AiState } from "./ai";
import { sfx } from "./audio";
import { resolveCombat } from "./combat";
import { H, STEP, W } from "./constants";
import { blockEdges, createFighter, pushApart, resetFighter, updateFighter } from "./fighter";
import type { HudStore } from "./hudStore";
import { input } from "./input";
import { renderScene } from "./render";
import { matchWinner, roundWinner } from "./rules";
import {
  emptyInput,
  type Fighter,
  type HudPlayer,
  type HudState,
  type InputSource,
  type MatchPhase,
  type MatchSetup,
  type Particle,
  type Projectile,
} from "./types";

const INTRO_TIME = 1.9;
const KO_TIME = 2.8;

export function initialHud(setup: MatchSetup): HudState {
  const mk = (id: MatchSetup["p1"], source: InputSource): HudPlayer => {
    const c = FIGHTERS[id];
    return {
      name: c.name,
      hp: c.maxHp,
      maxHp: c.maxHp,
      energy: 0,
      maxEnergy: c.maxEnergy,
      specialCost: c.specialCost,
      wins: 0,
      source,
      color: c.auraColor,
    };
  };
  return {
    p1: mk(setup.p1, "keyboard"),
    p2: mk(setup.p2, setup.mode === "cpu" ? "cpu" : "keyboard"),
    round: 1,
    banner: null,
    paused: false,
    phase: "intro",
    winner: null,
  };
}

/**
 * Motore di gioco: possiede il game loop (requestAnimationFrame), la simulazione
 * a passo fisso e il disegno su Canvas. React riceve solo lo stato dell'HUD.
 */
export class Game {
  private ctx: CanvasRenderingContext2D;
  private raf = 0;
  private last = 0;
  private acc = 0;
  private time = 0;
  private phase: MatchPhase = "intro";
  private phaseT = 0;
  private round = 1;
  private wins: [number, number] = [0, 0];
  private roundResult: 0 | 1 | null = null;
  private paused = false;
  private shake = 0;
  private fighters: [Fighter, Fighter];
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private ai: AiState = createAi();
  private sources: [InputSource, InputSource];
  private running = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private setup: MatchSetup,
    private hud: HudStore,
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D non disponibile");
    this.ctx = ctx;
    this.fighters = [createFighter(0, FIGHTERS[setup.p1]), createFighter(1, FIGHTERS[setup.p2])];
    const solo = setup.mode === "cpu";
    this.sources = [input.defaultSource(0, solo), solo ? "cpu" : input.defaultSource(1, false)];
    this.publish();
  }

  start() {
    if (this.running) return;
    this.running = true;
    input.attach();
    this.last = performance.now();
    sfx.play("round");
    this.raf = requestAnimationFrame(this.frame);
  }

  destroy() {
    if (!this.running) return;
    this.running = false;
    cancelAnimationFrame(this.raf);
    input.detach();
  }

  setPaused(p: boolean) {
    if (this.phase === "matchEnd") return;
    this.paused = p;
    if (!p) this.fighters.forEach(blockEdges);
    this.publish();
  }

  rematch() {
    this.wins = [0, 0];
    this.round = 1;
    this.paused = false;
    this.startRound();
  }

  private startRound() {
    this.fighters.forEach(resetFighter);
    this.projectiles = [];
    this.particles = [];
    this.ai = createAi();
    this.phase = "intro";
    this.phaseT = 0;
    this.roundResult = null;
    sfx.play("round");
  }

  private frame = (now: number) => {
    if (!this.running) return;
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    // Controller e tastiera vengono letti a ogni frame, anche in pausa.
    input.poll();
    if (input.pauseEdge) this.setPaused(!this.paused);
    if (!this.paused) {
      this.acc += dt;
      let stepped = false;
      while (this.acc >= STEP) {
        this.step(STEP);
        this.acc -= STEP;
        stepped = true;
      }
      if (stepped) input.consumeTaps();
    }
    this.render();
    this.publish();
    this.raf = requestAnimationFrame(this.frame);
  };

  private step(dt: number) {
    this.time += dt;
    this.phaseT += dt;
    this.shake = Math.max(0, this.shake - 40 * dt);
    const [a, b] = this.fighters;
    const solo = this.setup.mode === "cpu";
    const fighting = this.phase === "fight";

    let inA = emptyInput();
    let inB = emptyInput();
    const readA = input.player(0, solo);
    if (readA.source) this.sources[0] = readA.source;
    if (fighting) inA = readA.state;
    if (solo) {
      if (fighting) {
        inB = aiInput(this.ai, b, a, this.projectiles, DIFFICULTIES[this.setup.difficulty], dt);
      }
    } else {
      const readB = input.player(1, false);
      if (readB.source) this.sources[1] = readB.source;
      if (fighting) inB = readB.state;
    }

    const fx = {
      spawnProjectile: (p: Projectile) => {
        this.projectiles.push(p);
      },
      sound: sfx.play.bind(sfx),
      dust: (x: number, dir: 1 | 0 | -1, power: number) => {
        const n = 3 + Math.round(power * 4);
        for (let i = 0; i < n; i++) {
          const side = dir !== 0 ? dir : i % 2 ? 1 : -1;
          this.particles.push({
            x: x + side * (6 + Math.random() * 14),
            y: 2 + Math.random() * 5,
            vx: side * (50 + Math.random() * 150 * power),
            vy: 15 + Math.random() * 45,
            life: 0.28 + Math.random() * 0.2,
            color: ANIM.dustColor,
            dust: 5 + Math.random() * 6 * power,
          });
        }
      },
    };
    updateFighter(a, b, inA, dt, fx);
    updateFighter(b, a, inB, dt, fx);
    pushApart(a, b);

    for (const p of this.projectiles) {
      p.x += p.vx * dt;
      if (p.x < -60 || p.x > W + 60) p.dead = true;
    }
    resolveCombat(this.fighters, this.projectiles, {
      hit: (x, y, heavy, blocked, color) => {
        sfx.play(blocked ? "block" : heavy ? "heavy" : "light");
        this.shake = Math.max(this.shake, blocked ? 3 : heavy ? 12 : 6);
        const n = blocked ? 5 : heavy ? 14 : 8;
        for (let i = 0; i < n; i++) {
          const ang = Math.random() * Math.PI * 2;
          const sp = 80 + Math.random() * (heavy ? 320 : 200);
          this.particles.push({
            x,
            y,
            vx: Math.cos(ang) * sp,
            vy: Math.sin(ang) * sp + 80,
            life: 0.25 + Math.random() * 0.25,
            color: blocked ? "#ffffff" : i % 2 ? color : "#fff3c4",
          });
        }
      },
      ko: () => {
        sfx.play("ko");
        this.shake = 18;
      },
    });
    this.projectiles = this.projectiles.filter((p) => !p.dead);
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.dust === undefined) p.vy -= 900 * dt;
      else {
        const drag = Math.max(0, 1 - 5 * dt);
        p.vx *= drag;
        p.vy *= drag;
      }
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    if (this.phase === "intro" && this.phaseT >= INTRO_TIME) {
      this.phase = "fight";
      this.phaseT = 0;
      this.fighters.forEach(blockEdges);
    } else if (this.phase === "fight" && (a.hp <= 0 || b.hp <= 0)) {
      this.roundResult = roundWinner(a.hp, b.hp);
      if (this.roundResult !== null) this.wins[this.roundResult] += 1;
      this.phase = "ko";
      this.phaseT = 0;
    } else if (this.phase === "ko" && this.phaseT >= KO_TIME) {
      if (matchWinner(this.wins) !== null) {
        this.phase = "matchEnd";
        this.phaseT = 0;
      } else {
        this.round += 1;
        this.startRound();
      }
    }
  }

  private banner(): string | null {
    if (this.phase === "intro") return this.phaseT < 1.15 ? `Round ${this.round}` : "Combatti!";
    if (this.phase === "ko") {
      if (this.phaseT < 1) return this.roundResult === null ? "Doppio K.O." : "K.O.";
      if (this.roundResult === null) return "Round da ripetere";
      return `${this.fighters[this.roundResult].cfg.name} vince il round`;
    }
    return null;
  }

  private publish() {
    const mk = (i: 0 | 1): HudPlayer => {
      const f = this.fighters[i];
      return {
        name: f.cfg.name,
        hp: Math.ceil(f.hp),
        maxHp: f.cfg.maxHp,
        energy: Math.floor(f.energy),
        maxEnergy: f.cfg.maxEnergy,
        specialCost: f.cfg.specialCost,
        wins: this.wins[i],
        source: this.sources[i],
        color: f.cfg.auraColor,
      };
    };
    this.hud.set({
      p1: mk(0),
      p2: mk(1),
      round: this.round,
      banner: this.banner(),
      paused: this.paused,
      phase: this.phase,
      winner: this.phase === "matchEnd" ? matchWinner(this.wins) : null,
    });
  }

  private render() {
    const { ctx, canvas } = this;
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    renderScene(ctx, {
      arena: this.setup.arena,
      fighters: this.fighters,
      projectiles: this.projectiles,
      particles: this.particles,
      time: this.time,
      shake: this.paused ? 0 : this.shake,
    });
  }
}
