import { Skull } from "lucide-react";
import { getGameOverStats } from "@/game/config/screen-ui-config";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import { ResultScreen } from "./ResultScreen";

export const GameOverScreen = () => {
  const gameSession = useGameUiStore((state) => state.gameSession);
  const bestCombo = useGameUiStore((state) => state.combo.best);
  const runStats = useGameUiStore((state) => state.runStats);

  return (
    <ResultScreen
      icon={<Skull className="size-16" />}
      stats={getGameOverStats(
        gameSession.currentWave,
        gameSession.totalWaves,
        bestCombo,
        runStats
      )}
      title="GAME OVER"
      tone="danger"
    />
  );
};
