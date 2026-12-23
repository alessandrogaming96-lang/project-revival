// Unico punto in cui vivono statistiche e comportamenti dei lottatori.
// Per bilanciare o aggiungere un personaggio basta modificare questo file.

export type FighterId = "zeus" | "poseidon";
/** bolt = proiettile a distanza, surge = affondo in scatto con onda */
export type SpecialType = "bolt" | "surge";
export type WeaponType = "lightning" | "trident";

/** Durate in secondi delle tre fasi di un attacco. */
export interface AttackTiming {
  startup: number;
  active: number;
  recovery: number;
}

export interface FighterPalette {
  skin: string;
  tunic: string;
  trim: string;
  hair: string;
  weapon: string;
}

export interface FighterConfig {
  id: FighterId;
  name: string;
  epithet: string;
  style: string;
  /** Punti vita massimi */
  maxHp: number;
  /** Velocità di camminata in px/s */
  moveSpeed: number;
  /** Velocità verticale iniziale del salto in px/s */
  jumpForce: number;
  /** Portata degli attacchi in px oltre il corpo */
  reach: number;
  lightDmg: number;
  heavyDmg: number;
  /** Frazione di danno annullata in parata (0..1) */
  guardMitigation: number;
  /** Energia consumata dalla mossa speciale */
  specialCost: number;
  specialType: SpecialType;
  specialDmg: number;
  /** Velocità del proiettile (bolt) o dello scatto (surge) in px/s */
  specialSpeed: number;
  auraColor: string;
  weaponType: WeaponType;
  maxEnergy: number;
  /** Energia guadagnata al secondo */
  energyPerSecond: number;
  /** Energia guadagnata per punto di danno inflitto */
  energyPerDamage: number;
  lightTiming: AttackTiming;
  heavyTiming: AttackTiming;
  specialTiming: AttackTiming;
  /** Spinta inflitta in px/s */
  lightKnockback: number;
  heavyKnockback: number;
  specialKnockback: number;
  bareChest: boolean;
  palette: FighterPalette;
}

export const FIGHTERS: Record<FighterId, FighterConfig> = {
  zeus: {
    id: "zeus",
    name: "Zeus",
    epithet: "Signore del Fulmine",
    style: "Ibrido a distanza: tiene lontano l'avversario con il fulmine.",
    maxHp: 100,
    moveSpeed: 300,
    jumpForce: 800,
    reach: 70,
    lightDmg: 6,
    heavyDmg: 12,
    guardMitigation: 0.6,
    specialCost: 50,
    specialType: "bolt",
    specialDmg: 16,
    specialSpeed: 720,
    auraColor: "#ffd84a",
    weaponType: "lightning",
    maxEnergy: 100,
    energyPerSecond: 5,
    energyPerDamage: 1.5,
    lightTiming: { startup: 0.07, active: 0.1, recovery: 0.13 },
    heavyTiming: { startup: 0.2, active: 0.12, recovery: 0.28 },
    specialTiming: { startup: 0.26, active: 0.08, recovery: 0.3 },
    lightKnockback: 240,
    heavyKnockback: 430,
    specialKnockback: 380,
    bareChest: false,
    palette: {
      skin: "#e8b48a",
      tunic: "#f4f1e6",
      trim: "#e0a92e",
      hair: "#f2f2f2",
      weapon: "#ffe45c",
    },
  },
  poseidon: {
    id: "poseidon",
    name: "Poseidone",
    epithet: "Scuotitore della Terra",
    style: "Corpo a corpo ad alta portata: tridente lungo, colpi pesanti.",
    maxHp: 125,
    moveSpeed: 245,
    jumpForce: 740,
    reach: 112,
    lightDmg: 7,
    heavyDmg: 17,
    guardMitigation: 0.78,
    specialCost: 60,
    specialType: "surge",
    specialDmg: 20,
    specialSpeed: 820,
    auraColor: "#35d6e6",
    weaponType: "trident",
    maxEnergy: 100,
    energyPerSecond: 4,
    energyPerDamage: 1.3,
    lightTiming: { startup: 0.1, active: 0.1, recovery: 0.17 },
    heavyTiming: { startup: 0.26, active: 0.13, recovery: 0.34 },
    specialTiming: { startup: 0.2, active: 0.3, recovery: 0.36 },
    lightKnockback: 260,
    heavyKnockback: 500,
    specialKnockback: 560,
    bareChest: true,
    palette: {
      skin: "#c98f6b",
      tunic: "#127a8c",
      trim: "#d9b24a",
      hair: "#1d4f66",
      weapon: "#bfeff5",
    },
  },
};

export const FIGHTER_IDS: FighterId[] = ["zeus", "poseidon"];
