import { Button } from "@/components/ui/button";
import { ArenaPreview, FighterPortrait } from "./Previews";
import { useMenuNav } from "./useMenuNav";

export function TitleScreen({ onPlay }: { onPlay: () => void }) {
  useMenuNav(true);
  return (
    <main className="relative grid min-h-dvh grid-cols-2 grid-rows-[auto_minmax(0,1fr)] gap-x-4 overflow-hidden px-4 pt-10 text-center sm:px-6 landscape:grid-cols-[minmax(0,1fr)_minmax(0,auto)_minmax(0,1fr)] landscape:grid-rows-1 landscape:pt-0">
      <ArenaPreview
        arena="olympus"
        animated
        className="absolute inset-0 h-full w-full object-cover opacity-70"
      />
      <div className="absolute inset-0 bg-linear-to-b from-background/70 via-background/40 to-background" />
      <div className="relative z-10 col-span-2 flex flex-col items-center self-center landscape:col-span-1 landscape:col-start-2 landscape:row-start-1 landscape:w-[40vw] landscape:py-6">
        <p className="font-display text-xs tracking-[0.5em] text-gold uppercase sm:text-sm">
          Gli dèi scendono in arena
        </p>
        <h1
          className="mt-4 font-display text-5xl leading-none font-black text-gold uppercase sm:text-7xl landscape:text-[clamp(2rem,6.5vw,6rem)]"
          style={{ textShadow: "0 4px 0 oklch(0.3 0.08 60), 0 0 40px oklch(0.82 0.15 85 / 45%)" }}
        >
          Olympus
          <span className="block text-foreground">Kombat</span>
        </h1>
        <p className="mt-5 max-w-md text-base text-foreground/85 sm:text-lg">
          Zeus contro Poseidone. Al meglio dei tre round, contro la CPU o in due sulla stessa
          tastiera.
        </p>
        <Button
          data-nav
          data-nav-default
          onClick={onPlay}
          className="mt-8 h-14 px-14 font-display text-xl font-bold tracking-[0.3em] uppercase focus:ring-3 focus:ring-foreground"
        >
          Play
        </Button>
        <p className="mt-4 text-sm text-muted-foreground">
          Tastiera, controller o comandi a tocco. Premi un tasto del controller per attivarlo.
        </p>
      </div>
      <FighterPortrait
        fighter="zeus"
        className="pointer-events-none relative z-10 max-h-[45dvh] w-full max-w-[26rem] self-end justify-self-start object-contain object-bottom landscape:col-start-1 landscape:row-start-1 landscape:max-h-[80dvh] landscape:max-w-none landscape:justify-self-end"
      />
      <FighterPortrait
        fighter="poseidon"
        facing={-1}
        className="pointer-events-none relative z-10 max-h-[45dvh] w-full max-w-[26rem] self-end justify-self-end object-contain object-bottom landscape:col-start-3 landscape:row-start-1 landscape:max-h-[80dvh] landscape:max-w-none landscape:justify-self-start"
      />
    </main>
  );
}
