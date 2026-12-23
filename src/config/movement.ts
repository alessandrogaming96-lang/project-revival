// Feeling di movimento e animazione procedurale, uguale per tutti i lottatori.
// Velocità massima, salto, danni e tempi degli attacchi restano in fighters.ts.

export const MOVEMENT = {
  /** Accelerazione a terra verso la velocità di camminata (px/s²) */
  groundAccel: 4600,
  /** Accelerazione a terra quando si inverte la direzione (px/s²) */
  groundTurn: 7200,
  /** Frenata a terra senza direzione premuta (px/s²) */
  groundBrake: 5600,
  /** Accelerazione orizzontale in aria (px/s²) */
  airAccel: 3800,
  /** Frenata in aria senza direzione premuta, o sopra la velocità massima (px/s²) */
  airDrag: 1500,
  /** Velocità massima in aria come frazione di moveSpeed */
  airSpeedFactor: 0.9,

  /** Il fast-fall si attiva tenendo Giù quando la velocità verticale scende sotto questa soglia (px/s) */
  fastFallMinVy: 160,
  /** Velocità di caduta impressa subito all'attivazione (px/s) */
  fastFallSpeed: 620,
  /** Moltiplicatore di gravità durante il fast-fall */
  fastFallGravity: 2.1,
  /** Velocità massima di caduta in fast-fall (px/s) */
  fastFallMaxSpeed: 1500,

  /** Secondi per cui un salto premuto in anticipo resta valido */
  jumpBuffer: 0.12,
  /** Secondi per cui un attacco premuto in anticipo resta valido */
  attackBuffer: 0.14,

  /** Finestra del doppio tocco sinistra/destra che attiva lo scatto (s) */
  doubleTapWindow: 0.22,
  /** Secondi per cui uno scatto richiesto in anticipo resta valido */
  dashBuffer: 0.1,
  dashSpeed: 780,
  dashTime: 0.14,
  dashCooldown: 0.55,
  /** Moltiplicatore di gravità durante lo scatto in aria */
  dashGravity: 0.15,

  /** Fermo immagine all'impatto (s) */
  hitstopLight: 0.05,
  hitstopHeavy: 0.085,
  hitstopBlocked: 0.035,
  hitstopKo: 0.12,
} as const;

export const ANIM = {
  /** Durata del giro su se stesso quando cambia direzione (s) */
  turnTime: 0.16,
  /** Molla dello squash-and-stretch */
  squashStiffness: 520,
  squashDamping: 26,
  jumpStretch: 0.17,
  landSquashBase: 0.08,
  landSquashPerSpeed: 1 / 4500,
  landSquashMax: 0.26,
  /** Respiro in idle */
  breathSpeed: 3,
  breathAmount: 0.018,
  /** Camminata: avanzamento del passo per px percorso, altezza del bob e inclinazione */
  strideRate: 0.046,
  walkBob: 3.5,
  /** Inclinazione del corpo (rad), seguita da una molla: corsa, spinta in accelerazione, frenata, inversione */
  leanStiffness: 380,
  leanDamping: 22,
  runLean: 0.13,
  accelLean: 0.15,
  brakeLean: 0.12,
  skidLean: 0.22,
  /** Velocità minima (px/s) perché l'inversione di marcia conti come scivolata */
  skidMinSpeed: 60,
  /** In aria: inclinazione per velocità orizzontale e per salita/picchiata */
  airTilt: 0.11,
  airPitch: 0.14,
  airPitchSpeed: 1100,
  /** Allungamento massimo in picchiata (fast-fall) */
  diveStretch: 0.17,
  dashTilt: 0.29,
  /** Polvere: intervallo minimo in scivolata (s), velocità d'impatto minima all'atterraggio (px/s) */
  dustEvery: 0.06,
  landDustSpeed: 500,
  dustColor: "#eadfc6",
  dustAlpha: 0.5,
  /** Scia dei fendenti: opacità, quota del recupero in cui svanisce, lunghezza della coda (0..1) */
  slashAlpha: 0.85,
  slashFade: 0.45,
  slashTail: 0.8,
  /** Scia dello scatto */
  trailEvery: 0.028,
  trailLife: 0.2,
  trailAlpha: 0.34,
  /** Anticipo visivo prima del colpo: arretramento (px), inclinazione e bagliore */
  telegraphPull: 9,
  telegraphTilt: 0.09,
  telegraphGlow: 0.35,
  /** Affondo visivo nella fase attiva (px) */
  strikeLunge: 10,
  /** Vibrazione durante il fermo immagine (px) */
  hitstopJitter: 3.5,
  /** Parte alta del corpo che segue in ritardo (molla): spinta per px/s di cambio velocità, limite in px */
  swayStiffness: 260,
  swayDamping: 13,
  swayGain: 0.5,
  swayMax: 20,
  /** Secondi per abbassarsi o rialzarsi del tutto, e quanto ci si abbassa in parata (0..1) */
  duckTime: 0.08,
  guardDuck: 0.18,
} as const;

/**
 * Scheletro procedurale: l'immagine del lottatore viene deformata su una griglia, come un
 * modello 2D con schiena, gambe e testa mobili. Altezze come frazione dell'altezza in piedi,
 * spostamenti in px logici. Solo aspetto: non tocca hitbox, tempi o fisica.
 */
export const RIG = {
  /** Celle della griglia di deformazione */
  cols: 8,
  rows: 20,
  /** Altezza dei fianchi e del petto */
  hip: 0.46,
  chest: 0.74,
  /** Oltre questa altezza (armi sopra la testa) la curva della schiena non cresce più */
  maxH: 1.35,
  /** Mezza distanza tra i piedi (px) e ampiezza del passo a forbice (px) */
  legSpan: 26,
  stride: 13,
  /** Sollevamento del piede che avanza (px) */
  stepLift: 9,
  /** Contro-oscillazione del busto a ogni passo (px alla testa) */
  walkCounter: 3,
  /** Px di curva alla testa per radiante di inclinazione, e quota di inclinazione che resta rotazione rigida */
  leanBend: 95,
  leanRot: 0.4,
  /** Quanto la curva della schiena abbassa la testa (px per px di curva) */
  bendDrop: 0.12,
  /** Accovacciata: discesa dei fianchi (px), compressione del busto (0..1), ginocchia in fuori e in avanti */
  crouchDrop: 36,
  crouchTorso: 0.08,
  crouchSpread: 0.22,
  kneeFwd: 7,
  /** Ginocchia che cedono all'atterraggio (per unità di schiacciamento) */
  landKnee: 2.6,
  /** Gambe raccolte in salita e distese in caduta (px ai piedi) */
  tuck: 20,
  tuckRise: 0.9,
  tuckFall: 0.4,
  /** Respiro (px al petto), molleggio della guardia e dondolio da fermo */
  breath: 2.2,
  idleBounce: 0.05,
  idleBounceSpeed: 5.5,
  idleSway: 1.6,
  /** Attacchi: caricamento all'indietro e affondo in avanti (px alla testa), spinta delle spalle (px) */
  windLight: 12,
  thrustLight: 16,
  windHeavy: 22,
  thrustHeavy: 28,
  reach: 7,
  heavyDip: 0.18,
  /** Colpo subito: curva di base, extra per px/s di spinta e limite dell'extra (px) */
  hitBend: 16,
  hitBendPerKb: 0.04,
  hitBendMax: 22,
  /** Parata e scatto (px alla testa) */
  guardBend: 9,
  dashBend: 18,
  /** Giro di 180°: quanto la testa anticipa i piedi (0 = tutto insieme) */
  twist: 0.55,
} as const;

/** Forma degli archi di fendente, nello spazio del lottatore (x in avanti, y verso il basso dai piedi). */
export interface SlashShape {
  cx: number;
  cy: number;
  /** Raggio in più rispetto alla portata del lottatore (px) */
  extra: number;
  /** Angoli di inizio e fine (rad, 0 = in avanti, negativo = verso l'alto) */
  from: number;
  to: number;
  /** Spessore massimo (px) */
  width: number;
}

export const SLASH: Record<"light" | "heavy" | "lightLow" | "heavyLow", SlashShape> = {
  light: { cx: -6, cy: -96, extra: 16, from: -0.85, to: 0.4, width: 20 },
  heavy: { cx: 2, cy: -88, extra: 12, from: -2.0, to: 0.62, width: 34 },
  lightLow: { cx: -6, cy: -44, extra: 16, from: 0.55, to: -0.3, width: 18 },
  heavyLow: { cx: 0, cy: -40, extra: 12, from: 0.75, to: -1.1, width: 30 },
};
