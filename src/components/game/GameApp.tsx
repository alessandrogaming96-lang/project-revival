import { useState } from "react";
import { sfx } from "@/engine/audio";
import { input } from "@/engine/input";
import type { MatchSetup } from "@/engine/types";
import { FightScreen } from "./FightScreen";
import { SetupScreen } from "./SetupScreen";
import { TitleScreen } from "./TitleScreen";

type Screen = "title" | "setup" | "fight";

/** Stato UI di React: menu, selezione e passaggio al combattimento. */
export function GameApp() {
  const [screen, setScreen] = useState<Screen>("title");
  const [swapped, setSwapped] = useState(false);
  const [setup, setSetup] = useState<MatchSetup>({
    mode: "cpu",
    difficulty: "normal",
    p1: "zeus",
    p2: "poseidon",
    arena: "olympus",
  });

  const swap = () => {
    input.swapped = !input.swapped;
    setSwapped(input.swapped);
    sfx.play("ui");
  };

  if (screen === "title") {
    return (
      <TitleScreen
        onPlay={() => {
          // Il gesto dell'utente sblocca l'audio del browser.
          sfx.unlock();
          sfx.play("ui");
          setScreen("setup");
        }}
      />
    );
  }
  if (screen === "setup") {
    return (
      <SetupScreen
        setup={setup}
        onChange={(next) => {
          sfx.play("ui");
          setSetup(next);
        }}
        swapped={swapped}
        onSwap={swap}
        onStart={() => setScreen("fight")}
        onBack={() => setScreen("title")}
      />
    );
  }
  return (
    <FightScreen setup={setup} swapped={swapped} onSwap={swap} onExit={() => setScreen("setup")} />
  );
}
