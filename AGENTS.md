<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Game architecture

- `src/engine/` holds the game loop, physics, combat, AI, input and Canvas drawing; it never imports React. Why: the engine must be portable to other platforms without a rewrite.
- `src/components/game/` holds React UI state only (menus, selection, HUD, end of match) and receives engine state through `engine/hudStore.ts`. Why: keeps 60 FPS simulation out of React renders.
- All fighter stats and behaviours live in `src/config/fighters.ts`; arenas, CPU difficulty and key/pad mappings live in their own files under `src/config/`. Why: balancing and new characters must not touch the engine.
- Movement feel (acceleration, braking, air control, fast-fall, input buffers, dash, hitstop) and procedural animation tuning live in `src/config/movement.ts`; `fighters.ts` keeps per-fighter stats only. Why: feel can be tuned without touching stats or the engine.
- Gamepads are read with `navigator.getGamepads()` every frame inside the engine loop (`engine/input.ts`), never only from events.
- Match rules that decide outcomes (`engine/rules.ts`) are pure functions covered by `src/test/rules.test.ts`.
- Sprite and background images are Lovable asset pointers in `src/assets/*.asset.json`; their URLs, anchors and crops live in `src/config/sprites.ts` and `ARENA_IMAGES` in `src/config/arenas.ts`; `engine/assets.ts` loads them and `engine/render.ts` falls back to vector drawing until they load. Why: art can be swapped without touching stats, hitboxes or the loop.
- Fighters are animated by deforming their sprite on a grid: `engine/rig.ts` turns fighter state into a pose and a pure `deform()` (covered by `src/test/rig.test.ts`), `engine/render.ts` draws the grid, and all rig tuning lives in `RIG` in `src/config/movement.ts`. Why: characters move like 2D models without extra art, and the look can be tuned without touching physics or hitboxes.
