import { createFileRoute } from "@tanstack/react-router";
import { GameApp } from "@/components/game/GameApp";

const title = "Olympus Kombat — Picchiaduro 2D degli dèi greci";
const description =
  "Zeus contro Poseidone in un picchiaduro arcade nel browser: 1P contro la CPU o 2P in locale, con tastiera e controller.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <GameApp />;
}
