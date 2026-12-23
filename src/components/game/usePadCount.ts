import { useEffect, useState } from "react";
import { readPads } from "@/engine/input";

/** Numero di controller connessi, aggiornato in tempo reale. */
export function usePadCount(): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const update = () => setCount(readPads().length);
    update();
    const id = window.setInterval(update, 400);
    window.addEventListener("gamepadconnected", update);
    window.addEventListener("gamepaddisconnected", update);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("gamepadconnected", update);
      window.removeEventListener("gamepaddisconnected", update);
    };
  }, []);
  return count;
}

/** Descrive i dispositivi assegnati a un giocatore. */
export function deviceLabel(
  player: 0 | 1,
  solo: boolean,
  padCount: number,
  swapped: boolean,
): string {
  if (solo) {
    if (player === 1) return "CPU";
    return padCount > 0 ? "Controller + Tastiera" : "Tastiera";
  }
  const keys = player === 0 ? "Tastiera (WASD)" : "Tastiera (Frecce)";
  const slot = swapped ? 1 - player : player;
  return slot < padCount ? `Controller ${slot + 1} + ${keys}` : keys;
}

export function swapLabel(padCount: number, swapped: boolean): string {
  if (padCount >= 2) return "Scambia i controller";
  return swapped ? "Assegna il controller a P1" : "Assegna il controller a P2";
}
