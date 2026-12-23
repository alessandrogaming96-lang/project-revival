import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ARENA_IDS, ARENAS } from "@/config/arenas";
import { DIFFICULTIES, DIFFICULTY_IDS } from "@/config/difficulty";
import { FIGHTER_IDS, FIGHTERS, type FighterConfig, type FighterId } from "@/config/fighters";
import type { GameMode, MatchSetup } from "@/engine/types";
import { ControlsLegend } from "./ControlsLegend";
import { ArenaPreview, FighterPortrait } from "./Previews";
import { useMenuNav } from "./useMenuNav";
import { deviceLabel, swapLabel, usePadCount } from "./usePadCount";

const optionClass =
  "rounded-md border border-border bg-card text-left transition-colors outline-hidden hover:border-gold/60 focus:ring-3 focus:ring-ring aria-pressed:border-gold aria-pressed:bg-accent";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-sm font-bold tracking-[0.3em] text-gold uppercase">
        {title}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-2 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="h-1.5 overflow-hidden rounded-full bg-background">
        <span
          className="block h-full rounded-full bg-gold"
          style={{ width: `${Math.round(Math.min(1, value) * 100)}%` }}
        />
      </span>
    </div>
  );
}

function FighterCard({
  cfg,
  selected,
  onSelect,
  label,
}: {
  cfg: FighterConfig;
  selected: boolean;
  onSelect: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      data-nav
      aria-pressed={selected}
      aria-label={`${label}: ${cfg.name}`}
      onClick={onSelect}
      className={`${optionClass} flex min-w-0 flex-col p-3`}
    >
      <FighterPortrait fighter={cfg.id} className="mx-auto h-28 w-auto sm:h-36" />
      <span className="mt-1 font-display text-lg font-bold">{cfg.name}</span>
      <span className="text-xs text-gold">{cfg.epithet}</span>
      <span className="mt-1 text-xs text-muted-foreground">{cfg.style}</span>
      <span className="mt-3 grid gap-1.5">
        <Stat label="Vita" value={cfg.maxHp / 130} />
        <Stat label="Velocità" value={cfg.moveSpeed / 320} />
        <Stat label="Portata" value={cfg.reach / 120} />
        <Stat label="Danno" value={cfg.heavyDmg / 18} />
        <Stat label="Parata" value={cfg.guardMitigation} />
      </span>
    </button>
  );
}

export function SetupScreen({
  setup,
  onChange,
  swapped,
  onSwap,
  onStart,
  onBack,
}: {
  setup: MatchSetup;
  onChange: (next: MatchSetup) => void;
  swapped: boolean;
  onSwap: () => void;
  onStart: () => void;
  onBack: () => void;
}) {
  useMenuNav(true, onBack);
  const padCount = usePadCount();
  const solo = setup.mode === "cpu";
  const modes: { id: GameMode; name: string; hint: string }[] = [
    { id: "cpu", name: "1P vs CPU", hint: "Sfida il computer" },
    { id: "local", name: "2P Locale", hint: "Due giocatori, stesso schermo" },
  ];
  const pick = (key: "p1" | "p2", id: FighterId) => onChange({ ...setup, [key]: id });

  return (
    <main className="mx-auto min-h-dvh w-full max-w-5xl px-4 pt-6 pb-32 sm:px-6">
      <header className="flex items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-black tracking-wider text-gold uppercase sm:text-3xl">
          Prepara l'incontro
        </h1>
        <Button data-nav variant="outline" onClick={onBack} className="focus:ring-3 focus:ring-ring">
          Indietro
        </Button>
      </header>

      <Section title="Modalità">
        <div className="grid grid-cols-2 gap-3">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              data-nav
              aria-pressed={setup.mode === m.id}
              onClick={() => onChange({ ...setup, mode: m.id })}
              className={`${optionClass} p-4`}
            >
              <span className="block font-display text-lg font-bold">{m.name}</span>
              <span className="block text-sm text-muted-foreground">{m.hint}</span>
            </button>
          ))}
        </div>
      </Section>

      {solo && (
        <Section title="Difficoltà CPU">
          <div className="grid grid-cols-3 gap-3">
            {DIFFICULTY_IDS.map((id) => (
              <button
                key={id}
                type="button"
                data-nav
                aria-pressed={setup.difficulty === id}
                onClick={() => onChange({ ...setup, difficulty: id })}
                className={`${optionClass} px-3 py-3 text-center font-display font-bold`}
              >
                {DIFFICULTIES[id].name}
              </button>
            ))}
          </div>
        </Section>
      )}

      <div className="grid gap-x-8 lg:grid-cols-2">
        {(["p1", "p2"] as const).map((key, i) => {
          const label = i === 0 ? "Giocatore 1" : solo ? "CPU" : "Giocatore 2";
          return (
            <Section key={key} title={label}>
              <p className="mb-3 inline-flex rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
                {i === 0 ? "P1" : "P2"} · {deviceLabel(i === 0 ? 0 : 1, solo, padCount, swapped)}
              </p>
              <div className="grid grid-cols-2 gap-3">
                {FIGHTER_IDS.map((id) => (
                  <FighterCard
                    key={id}
                    cfg={FIGHTERS[id]}
                    label={label}
                    selected={setup[key] === id}
                    onSelect={() => pick(key, id)}
                  />
                ))}
              </div>
            </Section>
          );
        })}
      </div>

      <Section title="Arena">
        <div className="grid grid-cols-3 gap-3">
          {ARENA_IDS.map((id) => (
            <button
              key={id}
              type="button"
              data-nav
              aria-pressed={setup.arena === id}
              onClick={() => onChange({ ...setup, arena: id })}
              className={`${optionClass} min-w-0 overflow-hidden`}
            >
              <ArenaPreview arena={id} className="aspect-video w-full" />
              <span className="block px-2 pt-2 font-display text-sm font-bold sm:px-3 sm:text-base">
                {ARENAS[id].name}
              </span>
              <span className="block px-2 pb-2 text-xs text-muted-foreground sm:px-3">
                {ARENAS[id].subtitle}
              </span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Comandi">
        <div className="rounded-md border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">
            {padCount === 0
              ? "Nessun controller rilevato: collegane uno e premi un suo tasto per attivarlo."
              : padCount === 1
                ? "1 controller collegato."
                : `${padCount} controller collegati.`}{" "}
            Tastiera e controller funzionano insieme, ognuno per il proprio giocatore.
          </p>
          {!solo && padCount > 0 && (
            <Button
              data-nav
              variant="secondary"
              onClick={onSwap}
              className="mt-3 focus:ring-3 focus:ring-ring"
            >
              {swapLabel(padCount, swapped)}
            </Button>
          )}
          <div className="mt-4">
            <ControlsLegend />
          </div>
        </div>
      </Section>

      <div className="fixed inset-x-0 bottom-0 border-t border-border bg-background/95 px-4 py-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <p className="min-w-0 truncate text-sm text-muted-foreground">
            {FIGHTERS[setup.p1].name} contro {FIGHTERS[setup.p2].name} · {ARENAS[setup.arena].name}
          </p>
          <Button
            data-nav
            data-nav-default
            onClick={onStart}
            className="h-12 shrink-0 px-8 font-display text-lg font-bold tracking-widest uppercase focus:ring-3 focus:ring-foreground"
          >
            Combatti!
          </Button>
        </div>
      </div>
    </main>
  );
}
