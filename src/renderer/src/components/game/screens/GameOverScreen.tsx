import { Skull } from "lucide-react";
import { getGameOverStats } from "@/game/config/screen-ui-config";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import { ResultScreen } from "./ResultScreen";

export const GameOverScreen = () => {
  const gameSession = useGameUiStore((state) => state.gameSession);
  const bestCombo = useGameUiStore((state) => state.combo.best);

  return (
    <ResultScreen
      icon={<Skull className="size-16" />}
      stats={getGameOverStats(
        gameSession.currentWave,
        gameSession.totalWaves,
        bestCombo
      )}
      title="GAME OVER"
      tone="danger"
    />
  );
};
