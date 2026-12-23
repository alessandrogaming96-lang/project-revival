import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import type { FighterId } from "@/config/fighters";
import { FIGHTER_SPRITES } from "@/config/sprites";
import { ROUNDS_TO_WIN } from "@/engine/constants";
import { Game, initialHud } from "@/engine/game";
import { createHudStore } from "@/engine/hudStore";
import { input } from "@/engine/input";
import { SOURCE_LABEL, type HudPlayer, type InputState, type MatchSetup } from "@/engine/types";
import { ControlsLegend } from "./ControlsLegend";
import { useMenuNav } from "./useMenuNav";
import { swapLabel, usePadCount } from "./usePadCount";

const hudText = "text-[clamp(9px,1.9cqw,20px)]";

function HudPortrait({ fighter }: { fighter: FighterId }) {
  const h = FIGHTER_SPRITES[fighter].hud;
  return (
    <div className="relative size-[8.5cqw] shrink-0 overflow-hidden rounded-full">
      <img
        src={h.src}
        alt=""
        className="absolute max-w-none"
        style={{
          width: `${(h.imgW / h.size) * 100}%`,
          left: `${(-h.x / h.size) * 100}%`,
          top: `${(-h.y / h.size) * 100}%`,
        }}
      />
    </div>
  );
}

function PlayerHud({
  p,
  tag,
  fighter,
  right,
}: {
  p: HudPlayer;
  tag: string;
  fighter: FighterId;
  right?: boolean;
}) {
  const hp = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
  const en = Math.max(0, Math.min(100, (p.energy / p.maxEnergy) * 100));
  const ready = p.energy >= p.specialCost;
  return (
    <div
      className={`flex min-w-0 flex-1 items-start gap-[1cqw] ${right ? "flex-row-reverse" : ""}`}
    >
      <HudPortrait fighter={fighter} />
      <div className={`flex min-w-0 flex-1 flex-col gap-[0.5cqw] ${right ? "items-end" : ""}`}>
        <div
          className={`flex w-full items-baseline gap-[1cqw] ${right ? "flex-row-reverse" : ""} ${hudText}`}
        >
          <span className="font-display font-black text-foreground uppercase">{p.name}</span>
          <span
            data-testid={`source-${tag}`}
            className="truncate rounded-full bg-background/70 px-[0.8cqw] text-[0.8em] text-gold"
          >
            {tag} · {SOURCE_LABEL[p.source]}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label={`Vita di ${p.name}`}
          aria-valuenow={p.hp}
          aria-valuemin={0}
          aria-valuemax={p.maxHp}
          className="h-[2.6cqw] w-full overflow-hidden rounded-xs border border-gold/70 bg-background/80"
        >
          <div
            className={`h-full bg-linear-to-r from-blood to-gold transition-[width] duration-150 ${right ? "ml-auto" : ""}`}
            style={{ width: `${hp}%` }}
          />
        </div>
        <div
          className={`flex w-[70%] items-center gap-[0.8cqw] ${right ? "flex-row-reverse" : ""}`}
        >
          <div
            role="progressbar"
            aria-label={`Energia di ${p.name}`}
            aria-valuenow={p.energy}
            aria-valuemin={0}
            aria-valuemax={p.maxEnergy}
            className="relative h-[1.3cqw] min-w-0 flex-1 overflow-hidden rounded-xs bg-background/80"
          >
            <div
              className={`h-full ${right ? "ml-auto" : ""}`}
              style={{ width: `${en}%`, backgroundColor: p.color, opacity: ready ? 1 : 0.6 }}
            />
            <span
              className="absolute inset-y-0 w-px bg-foreground/80"
              style={{ [right ? "right" : "left"]: `${(p.specialCost / p.maxEnergy) * 100}%` }}
            />
          </div>
          <span
            className={`font-display text-[clamp(7px,1.3cqw,14px)] font-bold uppercase ${ready ? "text-foreground" : "text-transparent"}`}
          >
            Speciale
          </span>
        </div>
        <div className={`flex gap-[0.6cqw] ${right ? "flex-row-reverse" : ""}`}>
          {Array.from({ length: ROUNDS_TO_WIN }, (_, i) => (
            <span
              key={i}
              className={`size-[1.5cqw] rotate-45 border border-gold ${i < p.wins ? "bg-gold" : "bg-background/60"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

const TOUCH_BTN =
  "flex size-14 touch-none items-center justify-center rounded-full border border-gold/50 bg-card/70 font-display text-lg font-bold text-foreground select-none active:bg-gold active:text-primary-foreground";

function TouchButton({
  action,
  label,
  children,
  className = "",
}: {
  action: keyof InputState;
  label: string;
  children: string;
  className?: string;
}) {
  const set = (v: boolean) => {
    input.touch[action] = v;
  };
  return (
    <button
      type="button"
      aria-label={label}
      className={`${TOUCH_BTN} ${className}`}
      onPointerDown={(e) => {
        e.preventDefault();
        set(true);
      }}
      onPointerUp={() => set(false)}
      onPointerCancel={() => set(false)}
      onPointerLeave={() => set(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  );
}

function TouchControls() {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 hidden items-end justify-between p-4 pb-6 pointer-coarse:flex">
      <div className="pointer-events-auto grid grid-cols-3 gap-1">
        <span />
        <TouchButton action="up" label="Salta">
          ▲
        </TouchButton>
        <span />
        <TouchButton action="left" label="Sinistra">
          ◀
        </TouchButton>
        <TouchButton action="down" label="Abbassati">
          ▼
        </TouchButton>
        <TouchButton action="right" label="Destra">
          ▶
        </TouchButton>
      </div>
      <div className="pointer-events-auto grid grid-cols-2 gap-2">
        <TouchButton action="guard" label="Parata">
          Par
        </TouchButton>
        <TouchButton action="special" label="Mossa speciale">
          Spe
        </TouchButton>
        <TouchButton action="light" label="Attacco leggero">
          Leg
        </TouchButton>
        <TouchButton action="heavy" label="Attacco pesante">
          Pes
        </TouchButton>
      </div>
    </div>
  );
}

export function FightScreen({
  setup,
  swapped,
  onSwap,
  onExit,
}: {
  setup: MatchSetup;
  swapped: boolean;
  onSwap: () => void;
  onExit: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [store] = useState(() => createHudStore(initialHud(setup)));
  const hud = useSyncExternalStore(store.subscribe, store.get, store.get);
  const padCount = usePadCount();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const w = Math.min(1920, Math.round(canvas.clientWidth * (window.devicePixelRatio || 1)));
      canvas.width = Math.max(480, w);
      canvas.height = Math.round((canvas.width * 9) / 16);
    };
    resize();
    window.addEventListener("resize", resize);
    const game = new Game(canvas, setup, store);
    gameRef.current = game;
    game.start();
    return () => {
      window.removeEventListener("resize", resize);
      game.destroy();
      gameRef.current = null;
    };
  }, [setup, store]);

  const ended = hud.phase === "matchEnd";
  const menuOpen = hud.paused || ended;
  useMenuNav(menuOpen);
  const winner = hud.winner === 0 ? hud.p1 : hud.winner === 1 ? hud.p2 : null;

  return (
    <main className="fixed inset-0 flex flex-col items-center justify-start bg-background pt-[10dvh] landscape:justify-center landscape:pt-0">
      <div className="@container relative aspect-video w-full max-w-[calc(100dvh*16/9)] overflow-hidden">
        <canvas
          ref={canvasRef}
          aria-label="Arena di combattimento"
          className="block h-full w-full"
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start gap-[2cqw] bg-linear-to-b from-background/75 to-transparent p-[1.6cqw] pb-[4cqw]">
          <PlayerHud p={hud.p1} tag="P1" fighter={setup.p1} />
          <div className="flex flex-col items-center gap-[0.6cqw]">
            <span
              className={`font-display font-bold whitespace-nowrap text-gold uppercase ${hudText}`}
            >
              Round {hud.round}
            </span>
            <button
              type="button"
              aria-label="Pausa"
              onClick={() => gameRef.current?.setPaused(true)}
              className="pointer-events-auto rounded-xs border border-gold/60 bg-background/70 px-[1.2cqw] py-[0.2cqw] text-[clamp(9px,1.6cqw,16px)] text-foreground"
            >
              II
            </button>
          </div>
          <PlayerHud p={hud.p2} tag="P2" fighter={setup.p2} right />
        </div>
        {hud.banner && !menuOpen && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-[4cqw]">
            <p
              role="status"
              className="text-center font-display text-[7cqw] leading-none font-black text-gold uppercase"
              style={{ textShadow: "0 0.4cqw 0 oklch(0.2 0.05 60), 0 0 3cqw oklch(0 0 0 / 80%)" }}
            >
              {hud.banner}
            </p>
          </div>
        )}
      </div>

      {!menuOpen && <TouchControls />}

      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={ended ? "Fine incontro" : "Pausa"}
          className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-background/90 p-4"
        >
          <div className="my-auto w-full max-w-xl rounded-md border border-border bg-card p-6 text-center">
            {ended ? (
              <>
                <p className="font-display text-sm tracking-[0.4em] text-gold uppercase">
                  Fine incontro
                </p>
                <h2 className="mt-2 font-display text-3xl font-black uppercase sm:text-4xl">
                  {winner ? `${winner.name} vince l'incontro!` : "Incontro concluso"}
                </h2>
                <p className="mt-2 text-lg text-muted-foreground">
                  {hud.p1.name} {hud.p1.wins} – {hud.p2.wins} {hud.p2.name}
                </p>
              </>
            ) : (
              <h2 className="font-display text-3xl font-black text-gold uppercase">Pausa</h2>
            )}
            <div className="mt-6 flex flex-col gap-3">
              {ended ? (
                <Button
                  data-nav
                  data-nav-default
                  onClick={() => gameRef.current?.rematch()}
                  className="h-12 font-display text-lg font-bold uppercase focus:ring-3 focus:ring-foreground"
                >
                  Rivincita
                </Button>
              ) : (
                <Button
                  data-nav
                  data-nav-default
                  onClick={() => gameRef.current?.setPaused(false)}
                  className="h-12 font-display text-lg font-bold uppercase focus:ring-3 focus:ring-foreground"
                >
                  Riprendi
                </Button>
              )}
              {!ended && setup.mode === "local" && padCount > 0 && (
                <Button
                  data-nav
                  variant="secondary"
                  onClick={onSwap}
                  className="h-12 focus:ring-3 focus:ring-ring"
                >
                  {swapLabel(padCount, swapped)}
                </Button>
              )}
              <Button
                data-nav
                variant="outline"
                onClick={onExit}
                className="h-12 font-display uppercase focus:ring-3 focus:ring-ring"
              >
                Menu principale
              </Button>
            </div>
            {!ended && (
              <div className="mt-6 text-left">
                <ControlsLegend />
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
