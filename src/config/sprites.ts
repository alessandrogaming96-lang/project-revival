import zeusIdleAsset from "@/assets/zeus-idle.png.asset.json";
import zeusAttackAsset from "@/assets/zeus-attack.png.asset.json";
import hudZeusAsset from "@/assets/hud-zeus.png.asset.json";
import poseidoneIdleAsset from "@/assets/poseidone-idle.png.asset.json";
import poseidoneAttackAsset from "@/assets/poseidone-attack.png.asset.json";
import hudPoseidoneAsset from "@/assets/hud-poseidone.png.asset.json";
import type { FighterId } from "./fighters";

// Immagini dei lottatori (asset CDN, puntatori in src/assets). Solo aspetto: statistiche,
// hitbox e tempi restano in fighters.ts e nel motore.

/** Altezza a schermo, in px logici, di un lottatore in piedi. */
export const SPRITE_HEIGHT = 168;

export interface PoseSprite {
  src: string;
  /** Colonna dell'immagine (px) che coincide con il centro del corpo. */
  anchorX: number;
  /** Riga dell'immagine (px) che poggia a terra. */
  feetY: number;
  /** Altezza in px immagine di un corpo in piedi: fissa la scala della posa. */
  bodyH: number;
  /** true se nell'immagine il lottatore guarda a sinistra. */
  flip: boolean;
}

export interface HudPortrait {
  src: string;
  /** Larghezza dell'immagine e riquadro quadrato da mostrare (px immagine). */
  imgW: number;
  x: number;
  y: number;
  size: number;
}

export interface FighterSprites {
  idle: PoseSprite;
  attack: PoseSprite;
  hud: HudPortrait;
}

export const FIGHTER_SPRITES: Record<FighterId, FighterSprites> = {
  zeus: {
    idle: { src: zeusIdleAsset.url, anchorX: 440, feetY: 957, bodyH: 755, flip: false },
    attack: { src: zeusAttackAsset.url, anchorX: 455, feetY: 996, bodyH: 772, flip: false },
    hud: { src: hudZeusAsset.url, imgW: 464, x: 116, y: 116, size: 232 },
  },
  poseidon: {
    idle: { src: poseidoneIdleAsset.url, anchorX: 440, feetY: 957, bodyH: 770, flip: false },
    attack: { src: poseidoneAttackAsset.url, anchorX: 460, feetY: 822, bodyH: 450, flip: true },
    hud: { src: hudPoseidoneAsset.url, imgW: 864, x: 198, y: 342, size: 468 },
  },
};
