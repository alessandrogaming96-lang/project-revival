import { ARENA_IMAGES, type ArenaId } from "@/config/arenas";
import { ANIM, RIG, SLASH } from "@/config/movement";
import { FIGHTER_SPRITES, SPRITE_HEIGHT, type PoseSprite } from "@/config/sprites";
import { getImage, preloadImages } from "./assets";
import { GROUND_Y, H, W } from "./constants";
import { attackPhase, isAttacking, isCrouching, type AttackPhase } from "./fighter";
import { deform, fighterPose, type RigPose } from "./rig";
import type { Fighter, Particle, Projectile } from "./types";

type Ctx = CanvasRenderingContext2D;

let preloaded = false;
function preload() {
  if (preloaded) return;
  preloaded = true;
  preloadImages([
    ...Object.values(ARENA_IMAGES).map((a) => a.src),
    ...Object.values(FIGHTER_SPRITES).flatMap((f) => [f.idle.src, f.attack.src]),
  ]);
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  ctx.fill();
}

function poly(ctx: Ctx, pts: number[]) {
  ctx.beginPath();
  for (let i = 0; i + 1 < pts.length; i += 2) {
    const x = pts[i] ?? 0;
    const y = pts[i + 1] ?? 0;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function vGradient(ctx: Ctx, y1: number, y2: number, stops: [number, string][]) {
  const g = ctx.createLinearGradient(0, y1, 0, y2);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

/* ---------------------------------- Arene ---------------------------------- */

function drawOlympus(ctx: Ctx, t: number) {
  ctx.fillStyle = vGradient(ctx, 0, GROUND_Y, [
    [0, "#1b2a6b"],
    [0.5, "#6b5fb5"],
    [0.85, "#f0a36b"],
    [1, "#ffd9a0"],
  ]);
  ctx.fillRect(0, 0, W, GROUND_Y);
  const sun = ctx.createRadialGradient(690, 330, 10, 690, 330, 230);
  sun.addColorStop(0, "rgba(255,246,210,0.95)");
  sun.addColorStop(0.25, "rgba(255,214,140,0.55)");
  sun.addColorStop(1, "rgba(255,200,120,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, GROUND_Y);

  ctx.fillStyle = "rgba(70,60,130,0.55)";
  poly(ctx, [
    0,
    GROUND_Y,
    0,
    330,
    110,
    250,
    220,
    330,
    330,
    270,
    470,
    360,
    600,
    290,
    760,
    350,
    880,
    280,
    W,
    340,
    W,
    GROUND_Y,
  ]);

  for (let i = 0; i < 6; i++) {
    const x = ((i * 220 + t * (6 + i * 2)) % (W + 320)) - 160;
    const y = 70 + ((i * 67) % 150);
    ctx.fillStyle = `rgba(255,236,220,${0.35 + (i % 3) * 0.12})`;
    ellipse(ctx, x, y, 80, 18);
    ellipse(ctx, x + 46, y - 12, 54, 18);
    ellipse(ctx, x - 50, y + 6, 46, 12);
  }

  // Tempio
  ctx.fillStyle = "#cfc0a3";
  poly(ctx, [130, 200, 480, 118, 830, 200]);
  ctx.fillStyle = "#b9a988";
  ctx.fillRect(130, 200, 700, 22);
  for (let i = 0; i < 6; i++) {
    const x = 160 + i * 124;
    const g = ctx.createLinearGradient(x, 0, x + 40, 0);
    g.addColorStop(0, "#a4947a");
    g.addColorStop(0.45, "#efe4cc");
    g.addColorStop(1, "#b3a385");
    ctx.fillStyle = g;
    ctx.fillRect(x, 222, 40, GROUND_Y - 222);
    ctx.fillStyle = "#d8cbb0";
    ctx.fillRect(x - 6, 222, 52, 10);
    ctx.fillRect(x - 6, GROUND_Y - 12, 52, 12);
  }

  ctx.fillStyle = vGradient(ctx, GROUND_Y, H, [
    [0, "#e2d6bb"],
    [1, "#9c8c6c"],
  ]);
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.strokeStyle = "rgba(60,40,20,0.18)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = -8; i <= 8; i++) {
    ctx.moveTo(W / 2 + i * 70, GROUND_Y);
    ctx.lineTo(W / 2 + i * 170, H);
  }
  ctx.moveTo(0, GROUND_Y + 26);
  ctx.lineTo(W, GROUND_Y + 26);
  ctx.moveTo(0, GROUND_Y + 60);
  ctx.lineTo(W, GROUND_Y + 60);
  ctx.stroke();
}

function drawHades(ctx: Ctx, t: number) {
  ctx.fillStyle = vGradient(ctx, 0, GROUND_Y, [
    [0, "#070205"],
    [0.55, "#2c070b"],
    [1, "#8a2410"],
  ]);
  ctx.fillRect(0, 0, W, GROUND_Y);

  ctx.fillStyle = "#1c0709";
  poly(ctx, [0, GROUND_Y, 0, 210, 60, 180, 120, 260, 170, GROUND_Y]);
  poly(ctx, [250, GROUND_Y, 300, 240, 350, 200, 400, 270, 430, GROUND_Y]);
  poly(ctx, [560, GROUND_Y, 600, 250, 660, 190, 710, 280, 740, GROUND_Y]);
  poly(ctx, [820, GROUND_Y, 860, 230, 920, 170, W, 220, W, GROUND_Y]);

  ctx.fillStyle = "#0d0305";
  for (let i = 0; i < 14; i++) {
    const x = i * 74 - 10;
    const len = 40 + ((i * 53) % 90);
    poly(ctx, [x, 0, x + 60, 0, x + 30, len]);
  }

  // Fiume di lava
  const lavaTop = GROUND_Y - 34;
  ctx.fillStyle = vGradient(ctx, lavaTop, GROUND_Y, [
    [0, "#ffcf5a"],
    [0.5, "#f0601c"],
    [1, "#7a1408"],
  ]);
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= W; x += 24) {
    ctx.lineTo(x, lavaTop + Math.sin(x * 0.03 + t * 1.6) * 4);
  }
  ctx.lineTo(W, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Fiamme
  const flames = [90, 330, 640, 880];
  flames.forEach((fx, i) => {
    const h = 70 + Math.sin(t * 7 + i * 2) * 14;
    const sway = Math.sin(t * 5 + i) * 8;
    const g = ctx.createLinearGradient(0, lavaTop - h, 0, lavaTop);
    g.addColorStop(0, "rgba(255,230,120,0)");
    g.addColorStop(0.4, "rgba(255,190,70,0.85)");
    g.addColorStop(1, "rgba(230,70,20,0.9)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(fx - 24, lavaTop + 4);
    ctx.quadraticCurveTo(fx - 18 + sway, lavaTop - h * 0.5, fx + sway, lavaTop - h);
    ctx.quadraticCurveTo(fx + 18 + sway, lavaTop - h * 0.5, fx + 24, lavaTop + 4);
    ctx.closePath();
    ctx.fill();
  });

  for (let i = 0; i < 26; i++) {
    const x = (i * 97 + Math.sin(t + i) * 22 + W) % W;
    const y = GROUND_Y - ((t * 34 + i * 61) % 400);
    ctx.fillStyle = `rgba(255,${150 + (i % 4) * 20},60,${0.25 + (i % 5) * 0.12})`;
    ctx.fillRect(x, y, 3, 3);
  }

  ctx.fillStyle = vGradient(ctx, GROUND_Y, H, [
    [0, "#3a1616"],
    [1, "#0f0506"],
  ]);
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.strokeStyle = "rgba(255,120,40,0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const x = 60 + i * 140;
    ctx.moveTo(x, GROUND_Y + 14);
    ctx.lineTo(x + 30, GROUND_Y + 40);
    ctx.lineTo(x + 10, GROUND_Y + 70);
  }
  ctx.stroke();
}

function drawAbyss(ctx: Ctx, t: number) {
  ctx.fillStyle = vGradient(ctx, 0, GROUND_Y, [
    [0, "#0d6f8a"],
    [0.45, "#063a57"],
    [1, "#03182b"],
  ]);
  ctx.fillRect(0, 0, W, GROUND_Y);

  for (let i = 0; i < 5; i++) {
    const x = 90 + i * 200 + Math.sin(t * 0.5 + i) * 30;
    ctx.fillStyle = `rgba(190,240,255,${0.05 + (i % 2) * 0.03})`;
    poly(ctx, [x, 0, x + 70, 0, x + 190, GROUND_Y, x + 40, GROUND_Y]);
  }

  ctx.fillStyle = "#0a3d55";
  const cols: [number, number][] = [
    [110, 230],
    [250, 170],
    [700, 190],
    [840, 260],
  ];
  for (const [x, top] of cols) {
    ctx.fillRect(x, top, 44, GROUND_Y - top);
    ctx.fillRect(x - 8, top, 60, 12);
    poly(ctx, [x, top, x + 14, top - 16, x + 26, top - 4, x + 44, top]);
  }
  ctx.fillRect(240, 150, 520, 20);

  ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const x = 40 + i * 112;
    const h = 60 + ((i * 37) % 60);
    const sway = Math.sin(t * 1.4 + i) * 16;
    ctx.strokeStyle = i % 2 ? "#12806b" : "#0c5f5a";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 4);
    ctx.quadraticCurveTo(x + sway, GROUND_Y - h * 0.5, x + sway * 1.4, GROUND_Y - h);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(220,250,255,0.4)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 22; i++) {
    const x = (i * 131 + Math.sin(t * 1.2 + i) * 14 + W) % W;
    const y = GROUND_Y - ((t * 40 + i * 71) % 460);
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 4), 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = vGradient(ctx, GROUND_Y, H, [
    [0, "#1f6a74"],
    [1, "#082634"],
  ]);
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.strokeStyle = "rgba(200,245,255,0.14)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let r = 0; r < 3; r++) {
    const y = GROUND_Y + 18 + r * 26;
    ctx.moveTo(0, y);
    for (let x = 0; x <= W; x += 30) ctx.lineTo(x, y + Math.sin(x * 0.04 + r + t * 0.8) * 3);
  }
  ctx.stroke();
}

export function drawArena(ctx: Ctx, id: ArenaId, t: number) {
  preload();
  const bg = ARENA_IMAGES[id];
  const img = getImage(bg.src);
  ctx.save();
  if (img) {
    // Copre tutta la scena e allinea il pavimento dell'immagine a GROUND_Y.
    const s = Math.max(
      W / img.width,
      GROUND_Y / bg.groundY,
      (H - GROUND_Y) / (img.height - bg.groundY),
    );
    ctx.drawImage(
      img,
      (W - img.width * s) / 2,
      GROUND_Y - bg.groundY * s,
      img.width * s,
      img.height * s,
    );
  } else if (id === "olympus") drawOlympus(ctx, t);
  else if (id === "hades") drawHades(ctx, t);
  else drawAbyss(ctx, t);
  ctx.restore();
}

/* -------------------------------- Lottatori -------------------------------- */

function limb(ctx: Ctx, pts: number[], w: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i + 1 < pts.length; i += 2) {
    const x = pts[i] ?? 0;
    const y = pts[i + 1] ?? 0;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawWeapon(ctx: Ctx, f: Fighter, color: string, trim: string, scale: number) {
  const fwd = (f.cfg.reach - 26) * scale;
  ctx.lineCap = "round";
  ctx.lineJoin = "miter";
  if (f.cfg.weaponType === "lightning") {
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = color;
    ctx.lineWidth = 5 * scale;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(fwd * 0.12, -8 * scale);
    ctx.lineTo(fwd * 0.34, 5 * scale);
    ctx.lineTo(fwd * 0.58, -7 * scale);
    ctx.lineTo(fwd * 0.8, 5 * scale);
    ctx.lineTo(fwd, 0);
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else {
    const head = fwd - 22;
    limb(ctx, [-48, 0, head, 0], 5, trim);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(head, -13);
    ctx.lineTo(head, 13);
    ctx.moveTo(head, 0);
    ctx.lineTo(fwd, 0);
    ctx.moveTo(head, -13);
    ctx.lineTo(fwd - 4, -13);
    ctx.moveTo(head, 13);
    ctx.lineTo(fwd - 4, 13);
    ctx.stroke();
  }
}

function drawSurge(ctx: Ctx, f: Fighter) {
  const cfg = f.cfg;
  ctx.fillStyle = cfg.auraColor;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.moveTo(-70, 0);
  ctx.quadraticCurveTo(10, -30, 40, -120);
  ctx.quadraticCurveTo(cfg.reach + 10, -110, cfg.reach + 40, -30);
  ctx.quadraticCurveTo(cfg.reach + 20, -8, cfg.reach + 46, 0);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawGuardArc(ctx: Ctx, f: Fighter, shY: number) {
  ctx.strokeStyle = f.cfg.auraColor;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(8, shY + 34, 62, -1.05, 1.05);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

interface Bounds {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
const boundsCache = new WeakMap<HTMLImageElement, Bounds>();

/** Riquadro che contiene i pixel visibili dell'immagine: la griglia lavora solo lì. */
function spriteBounds(img: HTMLImageElement): Bounds {
  const hit = boundsCache.get(img);
  if (hit) return hit;
  let b: Bounds = { x0: 0, y0: 0, x1: img.width, y1: img.height };
  try {
    const w = 96;
    const h = Math.max(1, Math.round((img.height / img.width) * w));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    if (g) {
      g.drawImage(img, 0, 0, w, h);
      const d = g.getImageData(0, 0, w, h).data;
      let x0 = w;
      let y0 = h;
      let x1 = -1;
      let y1 = -1;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if ((d[(y * w + x) * 4 + 3] ?? 0) < 8) continue;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
      if (x1 >= x0 && y1 >= y0) {
        const kx = img.width / w;
        const ky = img.height / h;
        b = {
          x0: Math.max(0, (x0 - 1) * kx),
          y0: Math.max(0, (y0 - 1) * ky),
          x1: Math.min(img.width, (x1 + 2) * kx),
          y1: Math.min(img.height, (y1 + 2) * ky),
        };
      }
    }
  } catch {
    // Immagine non leggibile: si usa l'intera superficie.
  }
  boundsCache.set(img, b);
  return b;
}

const NODES = new Float32Array((RIG.cols + 1) * (RIG.rows + 1) * 2);
const node = { x: 0, y: 0 };

/**
 * Disegna il lottatore deformando l'immagine su una griglia secondo la posa dello scheletro.
 * Il contesto è già ai piedi, orientato e ruotato.
 */
function drawSprite(
  ctx: Ctx,
  pose: PoseSprite,
  img: HTMLImageElement,
  rig: RigPose,
  white: boolean,
  glow: number,
) {
  const cols = RIG.cols;
  const rows = RIG.rows;
  const k = SPRITE_HEIGHT / pose.bodyH;
  const dir = pose.flip ? -1 : 1;
  const b = spriteBounds(img);
  const cw = (b.x1 - b.x0) / cols;
  const ch = (b.y1 - b.y0) / rows;
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      deform(rig, (b.x0 + i * cw - pose.anchorX) * k * dir, (pose.feetY - b.y0 - j * ch) * k, node);
      const n = (j * (cols + 1) + i) * 2;
      NODES[n] = node.x;
      NODES[n + 1] = -node.y;
    }
  }
  const base = ctx.getTransform();
  const pass = (overlap: number) => {
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const tl = (j * (cols + 1) + i) * 2;
        const bl = tl + (cols + 1) * 2;
        const x = NODES[tl] ?? 0;
        const y = NODES[tl + 1] ?? 0;
        const ax = (NODES[tl + 2] ?? 0) - x;
        const ay = (NODES[tl + 3] ?? 0) - y;
        const bx = (NODES[bl] ?? 0) - x;
        const by = (NODES[bl + 1] ?? 0) - y;
        ctx.setTransform(
          base.a * ax + base.c * ay,
          base.b * ax + base.d * ay,
          base.a * bx + base.c * by,
          base.b * bx + base.d * by,
          base.a * x + base.c * y + base.e,
          base.b * x + base.d * y + base.f,
        );
        // Le celle si sovrappongono appena, così non restano fessure tra una e l'altra.
        const ow = i < cols - 1 ? overlap : 0;
        const oh = j < rows - 1 ? overlap : 0;
        ctx.drawImage(
          img,
          b.x0 + i * cw,
          b.y0 + j * ch,
          cw + ow,
          ch + oh,
          0,
          0,
          1 + ow / cw,
          1 + oh / ch,
        );
      }
    }
  };
  ctx.save();
  pass(2);
  if (white || glow > 0) {
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = white ? 0.75 : glow;
    pass(0.5);
  }
  ctx.restore();
}

/** Scia dello scatto: sagome semitrasparenti del lottatore, senza immagini aggiuntive. */
function drawTrail(ctx: Ctx, f: Fighter) {
  if (f.trail.length === 0) return;
  const pose = FIGHTER_SPRITES[f.cfg.id].idle;
  const img = getImage(pose.src);
  const k = SPRITE_HEIGHT / pose.bodyH;
  for (const g of f.trail) {
    ctx.save();
    ctx.translate(g.x, GROUND_Y - g.y);
    ctx.scale(g.facing, 1);
    ctx.rotate(ANIM.dashTilt);
    ctx.globalAlpha = Math.max(0, g.life) * ANIM.trailAlpha;
    if (img) {
      ctx.scale(pose.flip ? -1 : 1, 0.92);
      ctx.drawImage(img, -pose.anchorX * k, -pose.feetY * k, img.width * k, img.height * k);
    } else {
      ctx.fillStyle = f.cfg.auraColor;
      ellipse(ctx, 0, -76, 26, 72);
    }
    ctx.restore();
  }
}

/** Mezzaluna tra due angoli: piena verso la testa del colpo, sottile in coda. */
function crescent(
  ctx: Ctx,
  cx: number,
  cy: number,
  r: number,
  tail: number,
  head: number,
  width: number,
) {
  const n = 16;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = lerp(tail, head, i / n);
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  for (let i = n; i >= 0; i--) {
    const u = i / n;
    const a = lerp(tail, head, u);
    const rr = r - width * Math.sin(Math.PI * Math.pow(u, 1.6));
    ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

/** Scia del fendente lungo la traiettoria del colpo. Solo aspetto: non tocca le hitbox. */
function drawSlash(ctx: Ctx, f: Fighter, atk: { phase: AttackPhase; k: number } | null) {
  if (!atk || atk.phase === "startup") return;
  if (f.state !== "light" && f.state !== "heavy") return;
  const A = ANIM;
  const s = SLASH[f.attackCrouch ? (f.state === "heavy" ? "heavyLow" : "lightLow") : f.state];
  let p = 1;
  let tailP = 0;
  let alpha = A.slashAlpha;
  if (atk.phase === "active") {
    p = 1 - (1 - atk.k) * (1 - atk.k);
    tailP = Math.max(0, p - A.slashTail);
  } else {
    const k = atk.k / A.slashFade;
    if (k >= 1) return;
    tailP = 1 - A.slashTail + A.slashTail * k;
    alpha *= 1 - k;
  }
  const head = lerp(s.from, s.to, p);
  const tail = lerp(s.from, s.to, tailP);
  const r = f.cfg.reach + s.extra;
  ctx.save();
  ctx.translate(f.x, GROUND_Y - f.y);
  ctx.scale(f.facing, 1);
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = alpha * 0.6;
  ctx.fillStyle = f.cfg.auraColor;
  crescent(ctx, s.cx, s.cy, r, tail, head, s.width);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#ffffff";
  crescent(ctx, s.cx, s.cy, r, tail, head, s.width * 0.4);
  ctx.restore();
}

export function drawFighter(ctx: Ctx, f: Fighter, t: number) {
  preload();
  const cfg = f.cfg;
  const pal = cfg.palette;
  const white = f.flash > 0 && Math.floor(f.flash * 40) % 2 === 0;
  const col = (c: string) => (white ? "#ffffff" : c);
  const st = f.state;
  const atk = attackPhase(f);
  const motion = fighterPose(f);

  drawTrail(ctx, f);
  ctx.save();
  ctx.translate(f.x, GROUND_Y);

  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ellipse(ctx, 0, 5, 36 - Math.min(16, f.y * 0.08), 7);

  if (f.energy >= cfg.specialCost && st !== "ko") {
    const g = ctx.createRadialGradient(0, -f.y - 78, 10, 0, -f.y - 78, 105);
    g.addColorStop(0, cfg.auraColor);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.28 + Math.sin(t * 7) * 0.1;
    ctx.fillStyle = g;
    ellipse(ctx, 0, -f.y - 78, 80, 105);
    ctx.globalAlpha = 1;
  }

  ctx.translate(0, -f.y);
  const sprites = FIGHTER_SPRITES[cfg.id];
  const striking = isAttacking(f) && atk !== null && atk.phase !== "recovery";
  const poseImg = getImage(striking ? sprites.attack.src : sprites.idle.src);
  const idleImg = getImage(sprites.idle.src);
  const hasSprite = poseImg !== null || idleImg !== null;
  // Con le immagini il giro di 180° lo fa lo scheletro; il disegno vettoriale si stringe e basta.
  ctx.scale(f.facing * (hasSprite ? 1 : Math.max(0.3, f.turn)), 1);

  if (st === "ko") {
    const k = Math.min(1, f.t / 0.35);
    ctx.translate(0, -14 * k);
    ctx.rotate((-Math.PI / 2) * k);
  } else {
    ctx.translate(motion.dx, -motion.lift);
    ctx.rotate(motion.rot);
    ctx.scale(motion.sx, motion.sy);
  }

  if (hasSprite) {
    if (st === "special" && atk?.phase === "active" && cfg.specialType === "surge")
      drawSurge(ctx, f);
    if (poseImg)
      drawSprite(ctx, striking ? sprites.attack : sprites.idle, poseImg, motion.rig, white, motion.glow);
    else if (idleImg) drawSprite(ctx, sprites.idle, idleImg, motion.rig, white, motion.glow);
    if (st === "guard") drawGuardArc(ctx, f, -120 + (isCrouching(f) ? 38 : 0));
    ctx.restore();
    drawSlash(ctx, f, atk);
    return;
  }

  const crouch = isCrouching(f) ? 1 : 0;
  const air = f.y > 0 && st !== "ko";
  const bob = st === "idle" || st === "guard" ? Math.sin(f.animT * 3.2) * 1.6 : 0;
  const hipY = -70 + crouch * 38;
  const shY = hipY - 50 + bob;
  const headY = shY - 22;
  const walk = st === "walk" ? Math.sin(f.animT * 14) : 0;

  const skin = col(pal.skin);
  const tunic = col(pal.tunic);
  const trim = col(pal.trim);
  const hair = col(pal.hair);

  // Braccio arretrato
  if (st === "guard") limb(ctx, [-8, shY + 6, 6, shY + 26, 22, shY + 20], 9, skin);
  else limb(ctx, [-8, shY + 6, -16 - walk * 6, shY + 24, -14 - walk * 10, shY + 42], 9, skin);

  // Gambe
  const fy = air ? -24 : 0;
  const by = air ? -10 : 0;
  const ffx = 16 + walk * 15 + crouch * 10;
  const bfx = -16 - walk * 15 - crouch * 10;
  limb(ctx, [-6, hipY, (bfx - 6) / 2 + 6 + crouch * 10, (hipY + by) / 2, bfx, by], 12, skin);
  limb(ctx, [6, hipY, (ffx + 6) / 2 + 9 + crouch * 12, (hipY + fy) / 2, ffx, fy], 12, skin);
  limb(ctx, [bfx - 2, by, bfx + 10, by], 6, trim);
  limb(ctx, [ffx - 2, fy, ffx + 10, fy], 6, trim);

  // Busto
  if (cfg.bareChest) {
    ctx.fillStyle = skin;
    poly(ctx, [-21, shY, 21, shY, 17, hipY, -17, hipY]);
    ctx.fillStyle = tunic;
    poly(ctx, [-17, hipY - 8, 17, hipY - 8, 24, hipY + 26, -24, hipY + 26]);
    ctx.fillStyle = trim;
    ellipse(ctx, -17, shY + 3, 11, 8);
  } else {
    ctx.fillStyle = tunic;
    poly(ctx, [-21, shY, 21, shY, 17, hipY, 24, hipY + 28, -24, hipY + 28, -17, hipY]);
    limb(ctx, [-18, shY + 2, 15, hipY - 4], 5, trim);
  }
  limb(ctx, [-16, hipY - 6, 16, hipY - 6], 5, trim);

  // Testa
  ctx.fillStyle = hair;
  ellipse(ctx, -2, headY - 3, 17, 17);
  ctx.beginPath();
  ctx.moveTo(-8, headY + 6);
  ctx.quadraticCurveTo(8, headY + 40, 18, headY + 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = skin;
  ellipse(ctx, 4, headY, 13.5, 14);
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.moveTo(2, headY + 6);
  ctx.quadraticCurveTo(10, headY + 30, 18, headY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#1a1a22";
  ellipse(ctx, 11, headY - 3, 2, 2.2);
  limb(ctx, [6, headY - 8, 15, headY - 7], 2.5, hair);
  if (cfg.weaponType === "lightning") {
    ctx.strokeStyle = trim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(1, headY - 2, 16.5, Math.PI * 1.02, Math.PI * 1.88);
    ctx.stroke();
  } else {
    ctx.fillStyle = trim;
    poly(ctx, [
      -10,
      headY - 14,
      -8,
      headY - 30,
      -2,
      headY - 18,
      3,
      headY - 33,
      8,
      headY - 18,
      14,
      headY - 28,
      14,
      headY - 12,
    ]);
  }

  // Braccio avanzato e arma
  const idleHand = { x: 20, y: shY + 36 };
  let hx = idleHand.x;
  let hy = idleHand.y;
  let ang = -1.35;
  let showWeapon = true;
  let wScale = 1;
  const ph = attackPhase(f);
  if (st === "guard") {
    hx = 24;
    hy = shY + 12;
    ang = -Math.PI / 2;
  } else if (st === "light" && ph) {
    const e = ph.phase === "startup" ? ph.k : ph.phase === "active" ? 1 : 1 - ph.k;
    hx = lerp(14, 50, e);
    hy = lerp(shY + 26, shY + (crouch ? 34 : 16), e);
    ang = lerp(-1.0, crouch ? 0.12 : 0, e);
  } else if (st === "heavy" && ph) {
    const up = { x: -4, y: shY - 26, a: -2.3 };
    const down = { x: 50, y: shY + (crouch ? 34 : 18), a: 0.12 };
    if (ph.phase === "startup") {
      hx = lerp(idleHand.x, up.x, ph.k);
      hy = lerp(idleHand.y, up.y, ph.k);
      ang = lerp(-1.35, up.a, ph.k);
    } else if (ph.phase === "active") {
      const k = Math.min(1, ph.k * 2.2);
      hx = lerp(up.x, down.x, k);
      hy = lerp(up.y, down.y, k);
      ang = lerp(up.a, down.a, k);
    } else {
      hx = lerp(down.x, idleHand.x, ph.k);
      hy = lerp(down.y, idleHand.y, ph.k);
      ang = lerp(down.a, -1.35, ph.k);
    }
  } else if (st === "special" && ph) {
    if (cfg.specialType === "bolt") {
      if (ph.phase === "startup") {
        hx = 4;
        hy = shY - 36;
        ang = -Math.PI / 2;
        wScale = 1 + ph.k * 0.6;
      } else {
        hx = 48;
        hy = shY + 6;
        showWeapon = false;
      }
    } else {
      hx = 46;
      hy = shY + 26;
      ang = 0.05;
    }
  } else if (st === "ko") {
    showWeapon = false;
    hx = 26;
    hy = shY + 10;
  }

  if (st === "special" && ph && cfg.specialType === "surge" && ph.phase === "active") {
    drawSurge(ctx, f);
  }

  limb(ctx, [8, shY + 6, (8 + hx) / 2 - 4, (shY + 6 + hy) / 2 + 8, hx, hy], 9, skin);
  if (showWeapon) {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(ang);
    drawWeapon(ctx, f, col(pal.weapon), trim, wScale);
    ctx.restore();
  }

  if (st === "guard") drawGuardArc(ctx, f, shY);

  ctx.restore();
  drawSlash(ctx, f, atk);
}

export function drawProjectile(ctx: Ctx, p: Projectile, t: number) {
  const dir = p.vx >= 0 ? 1 : -1;
  ctx.save();
  ctx.translate(p.x, GROUND_Y - p.y);
  ctx.scale(dir, 1);
  ctx.shadowColor = p.color;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = "#fffbe0";
  ctx.lineWidth = 6;
  ctx.lineJoin = "miter";
  ctx.lineCap = "round";
  const j = Math.sin(t * 60) * 3;
  ctx.beginPath();
  ctx.moveTo(-40, j);
  ctx.lineTo(-22, -9 - j);
  ctx.lineTo(-8, 7 + j);
  ctx.lineTo(8, -8);
  ctx.lineTo(20, 6);
  ctx.lineTo(36, 0);
  ctx.stroke();
  ctx.restore();
}

export interface Scene {
  arena: ArenaId;
  fighters: readonly Fighter[];
  projectiles: readonly Projectile[];
  particles: readonly Particle[];
  time: number;
  shake: number;
}

/** Disegna un frame completo. Il contesto deve essere già scalato a W x H logici. */
export function renderScene(ctx: Ctx, s: Scene) {
  ctx.save();
  if (s.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
  }
  drawArena(ctx, s.arena, s.time);
  // Chi sta attaccando viene disegnato sopra.
  const order = [...s.fighters].sort((a, b) => Number(isAttacking(a)) - Number(isAttacking(b)));
  for (const f of order) drawFighter(ctx, f, s.time);
  for (const p of s.projectiles) drawProjectile(ctx, p, s.time);
  for (const p of s.particles) {
    const fade = Math.max(0, Math.min(1, p.life * 3));
    ctx.fillStyle = p.color;
    if (p.dust !== undefined) {
      // Lo sbuffo si allarga mentre svanisce.
      ctx.globalAlpha = fade * ANIM.dustAlpha;
      ellipse(ctx, p.x, GROUND_Y - p.y, p.dust * (1.9 - fade * 0.9), p.dust * (1.5 - fade * 0.7));
      continue;
    }
    ctx.globalAlpha = fade;
    ctx.fillRect(p.x - 2.5, GROUND_Y - p.y - 2.5, 5, 5);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
