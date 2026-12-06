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

  useEffect(() => {
    if (!containerRef.current || gameRef.current) {
      return;
    }

    gameRef.current = createGame(containerRef.current);

    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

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
