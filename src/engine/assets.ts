// Cache delle immagini usate dal disegno su Canvas. Finché un'immagine non è
// pronta getImage restituisce null e il renderer usa il disegno vettoriale.

const cache = new Map<string, HTMLImageElement>();
const listeners = new Set<() => void>();

export function getImage(src: string): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  let img = cache.get(src);
  if (!img) {
    img = new Image();
    img.onload = () => listeners.forEach((l) => l());
    img.src = src;
    cache.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function preloadImages(srcs: readonly string[]) {
  for (const s of srcs) getImage(s);
}

/** Avvisa quando un'immagine finisce di caricarsi; restituisce la funzione per smettere. */
export function onImageLoad(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
