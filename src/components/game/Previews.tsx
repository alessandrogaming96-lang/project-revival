import { useEffect, useRef } from "react";
import type { ArenaId } from "@/config/arenas";
import { FIGHTERS, type FighterId } from "@/config/fighters";
import { GROUND_Y, H, W } from "@/engine/constants";
import { onImageLoad } from "@/engine/assets";
import { createFighter } from "@/engine/fighter";
import { drawArena, drawFighter } from "@/engine/render";

export function ArenaPreview({
  arena,
  animated = false,
  className,
}: {
  arena: ArenaId;
  animated?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let raf = 0;
    const draw = (now: number) => {
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      drawArena(ctx, arena, animated ? now / 1000 : 2);
      if (animated) raf = requestAnimationFrame(draw);
    };
    draw(0);
    const off = animated ? null : onImageLoad(() => draw(0));
    return () => {
      cancelAnimationFrame(raf);
      off?.();
    };
  }, [arena, animated]);
  return (
    <canvas
      ref={ref}
      width={animated ? 960 : 480}
      height={animated ? 540 : 270}
      aria-hidden="true"
      className={className}
    />
  );
}

export function FighterPortrait({
  fighter,
  facing = 1,
  className,
}: {
  fighter: FighterId;
  facing?: 1 | -1;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const f = createFighter(0, FIGHTERS[fighter]);
    f.facing = facing;
    f.energy = f.cfg.maxEnergy;
    f.x = 100 + facing * 5;
    const draw = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(4, 0, 0, 4, 0, (188 - GROUND_Y) * 4);
      drawFighter(ctx, f, 0.2);
    };
    draw();
    return onImageLoad(draw);
  }, [fighter, facing]);
  return <canvas ref={ref} width={800} height={800} aria-hidden="true" className={className} />;
}
