import { useEffect, useRef } from "react";
import type Phaser from "phaser";
import { createGame } from "@/game/create-game";
import { GAME_SESSION_PHASES } from "@/game/state/game-session-state";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import { cn } from "@/lib/utils";

export const GameCanvas = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  // Phaser draws its own reticle while playing, so the OS cursor is hidden.
  const isPlaying = useGameUiStore(
    (state) => state.gameSession.phase === GAME_SESSION_PHASES.PLAYING
  );

  const isStageMapOpen = useGameUiStore(
    (state) => state.gameSession.phase === GAME_SESSION_PHASES.STAGE_SELECT
  );

  useEffect(() => {
    if (!containerRef.current || gameRef.current) {
      return;
    }

    gameRef.current = createGame(containerRef.current);

    return () => {
      // Phaser finishes destroying on its next loop step, so a game left
      // asleep on the pause menu must be woken or it would never tear down.
      gameRef.current?.loop.wake();
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  // The map covers the whole arena. Only resume a loop we put to sleep.
  useEffect(() => {
    const game = gameRef.current;
    if (!isStageMapOpen || !game?.loop.running) return;
    game.loop.sleep();
    return () => {
      if (gameRef.current !== game || game.loop.running) return;
      game.loop.resetDelta();
      game.loop.wake();
    };
  }, [isStageMapOpen]);

  return (
    <div
      className={cn(
        "h-full w-full overflow-hidden bg-black",
        isPlaying && "cursor-none"
      )}
      ref={containerRef}
    />
  );
};
