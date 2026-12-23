export type DifficultyId = "easy" | "normal" | "hard";

export interface DifficultyConfig {
  id: DifficultyId;
  name: string;
  /** Secondi tra una decisione e la successiva (reattività) */
  reaction: number;
  /** Probabilità di parare un attacco in arrivo (0..1) */
  guardChance: number;
  /** Moltiplicatore della distanza a cui la CPU smette di avvicinarsi (1 = portata esatta) */
  engageFactor: number;
  /** Probabilità di usare la speciale quando è carica (0..1 per decisione) */
  specialChance: number;
  /** Probabilità di attaccare quando è a portata (0..1 per decisione) */
  aggression: number;
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    id: "easy",
    name: "Facile",
    reaction: 0.55,
    guardChance: 0.15,
    engageFactor: 1.18,
    specialChance: 0.1,
    aggression: 0.45,
  },
  normal: {
    id: "normal",
    name: "Normale",
    reaction: 0.3,
    guardChance: 0.45,
    engageFactor: 1.0,
    specialChance: 0.3,
    aggression: 0.7,
  },
  hard: {
    id: "hard",
    name: "Difficile",
    reaction: 0.14,
    guardChance: 0.8,
    engageFactor: 0.9,
    specialChance: 0.6,
    aggression: 0.9,
  },
};

export const DIFFICULTY_IDS: DifficultyId[] = ["easy", "normal", "hard"];
