import { useEffect, useRef } from "react";
import { readMenuPads } from "@/engine/input";

function navTargets(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>("[data-nav]")).filter(
    (e) => !e.hasAttribute("disabled") && e.getClientRects().length > 0,
  );
}

/** Sposta il focus sul controllo più vicino nella direzione indicata. */
export function moveFocus(dx: number, dy: number) {
  const els = navTargets();
  const cur = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  if (!cur || !els.includes(cur)) {
    els[0]?.focus();
    return;
  }
  const r = cur.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const e of els) {
    if (e === cur) continue;
    const rr = e.getBoundingClientRect();
    const ddx = rr.left + rr.width / 2 - cx;
    const ddy = rr.top + rr.height / 2 - cy;
    const along = dx * ddx + dy * ddy;
    if (along <= 6) continue;
    const across = Math.abs(dx !== 0 ? ddy : ddx);
    const score = along + across * 2.5;
    if (score < bestScore) {
      bestScore = score;
      best = e;
    }
  }
  if (best) {
    best.focus();
    best.scrollIntoView({ block: "nearest" });
  }
}

const KEY_DIRS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/**
 * Navigazione dei menu con frecce e controller. I controller vengono letti a
 * ogni frame con debounce: una pressione vale una sola volta, tenendo premuta
 * la direzione il focus avanza a intervalli.
 */
export function useMenuNav(enabled: boolean, onBack?: () => void) {
  const backRef = useRef(onBack);
  backRef.current = onBack;

  useEffect(() => {
    if (!enabled) return;
    const els = navTargets();
    if (!(document.activeElement instanceof HTMLElement) || !els.includes(document.activeElement)) {
      (els.find((e) => e.hasAttribute("data-nav-default")) ?? els[0])?.focus({ preventScroll: true });
    }

    const onKey = (e: KeyboardEvent) => {
      const d = KEY_DIRS[e.code];
      if (!d) return;
      e.preventDefault();
      moveFocus(d[0], d[1]);
    };
    window.addEventListener("keydown", onKey);

    let raf = 0;
    let prevConfirm = true;
    let prevBack = true;
    let prevDir = "";
    let nextRepeat = 0;
    const tick = (now: number) => {
      const p = readMenuPads();
      const dir = `${p.dx},${p.dy}`;
      if (p.dx !== 0 || p.dy !== 0) {
        if (dir !== prevDir) {
          moveFocus(p.dx, p.dx !== 0 ? 0 : p.dy);
          nextRepeat = now + 340;
        } else if (now >= nextRepeat) {
          moveFocus(p.dx, p.dx !== 0 ? 0 : p.dy);
          nextRepeat = now + 150;
        }
      }
      prevDir = dir;
      if (p.confirm && !prevConfirm && document.activeElement instanceof HTMLElement) {
        document.activeElement.click();
      }
      if (p.back && !prevBack) backRef.current?.();
      prevConfirm = p.confirm;
      prevBack = p.back;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("keydown", onKey);
      cancelAnimationFrame(raf);
    };
  }, [enabled]);
}
