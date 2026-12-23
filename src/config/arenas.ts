import arenaOlympusAsset from "@/assets/arena-olympus.png.asset.json";
import arenaUnderworldAsset from "@/assets/arena-underworld.png.asset.json";
import arenaAbyssAsset from "@/assets/arena-abyss.png.asset.json";
export type ArenaId = "olympus" | "hades" | "abyss";

export interface ArenaConfig {
  id: ArenaId;
  name: string;
  subtitle: string;
}

export const ARENAS: Record<ArenaId, ArenaConfig> = {
  olympus: { id: "olympus", name: "Monte Olimpo", subtitle: "Il tempio sopra le nuvole" },
  hades: { id: "hades", name: "Oltretomba", subtitle: "Le rive infuocate dell'Ade" },
  abyss: { id: "abyss", name: "Abisso Marino", subtitle: "Le rovine di Poseidone" },
};

export const ARENA_IDS: ArenaId[] = ["olympus", "hades", "abyss"];

/** Sfondo di ogni arena (asset CDN, puntatori in src/assets). groundY = riga dell'immagine su cui poggiano i piedi. */
export const ARENA_IMAGES: Record<ArenaId, { src: string; groundY: number }> = {
  olympus: { src: arenaOlympusAsset.url, groundY: 540 },
  hades: { src: arenaUnderworldAsset.url, groundY: 540 },
  abyss: { src: arenaAbyssAsset.url, groundY: 560 },
};
