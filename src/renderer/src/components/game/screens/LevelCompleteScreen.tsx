import { RotateCcw } from "lucide-react";
import { getLevelDefinition } from "@/game/config/stage-config";
import { getLevelCompleteStats } from "@/game/config/screen-ui-config";
import {
  emitGameplayCommand,
  GAMEPLAY_COMMANDS,
} from "@/game/events/gameplay-commands";
import { getNextPlayableLevel } from "@/game/state/stage-progress";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import { ResultScreen } from "./ResultScreen";
import { ScreenButton } from "./ScreenPrimitives";
import { startLevel } from "./screen-actions";

export const LevelCompleteScreen = () => {
  const gameSession = useGameUiStore((state) => state.gameSession);
  const bestCombo = useGameUiStore((state) => state.combo.best);
  const runStats = useGameUiStore((state) => state.runStats);
  const clearedLevelIds = useGameUiStore(
    (state) => state.stageProgress.clearedLevelIds,
  );
  const level = gameSession.selectedLevelId
    ? getLevelDefinition(gameSession.selectedLevelId)
    : null;
  const nextLevel = level ? getNextPlayableLevel(level, clearedLevelIds) : null;
  const isStageBeaten = level?.isBossLevel ?? false;

  return (
    <ResultScreen
      actions={
        <>
          {nextLevel && (
            <ScreenButton
              autoFocus
              onClick={() => {
                startLevel(nextLevel.id);
              }}
            >
              {isStageBeaten ? "NEXT STAGE" : "NEXT LEVEL"}
            </ScreenButton>
          )}
          <ScreenButton
            autoFocus={!nextLevel}
            onClick={() => {
              emitGameplayCommand(
                GAMEPLAY_COMMANDS.RETURN_TO_LEVEL_SELECT,
                undefined,
              );
            }}
          >
            LEVEL SELECT
          </ScreenButton>
          <ScreenButton
            className="gap-3"
            onClick={() => {
              emitGameplayCommand(GAMEPLAY_COMMANDS.RESTART_GAME, undefined);
            }}
          >
            <RotateCcw className="size-5" />
            RESTART LEVEL
          </ScreenButton>
          <ScreenButton
            onClick={() => {
              emitGameplayCommand(GAMEPLAY_COMMANDS.RETURN_TO_MENU, undefined);
            }}
          >
            MAIN MENU
          </ScreenButton>
        </>
      }
      stats={getLevelCompleteStats(gameSession.totalWaves, bestCombo, runStats)}
      title={isStageBeaten ? "STAGE COMPLETE" : "LEVEL COMPLETE"}
      tone="success"
    />
  );
};
