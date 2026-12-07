import { RotateCcw, Trophy } from "lucide-react";
import { getStageCompleteStats } from "@/game/config/screen-ui-config";
import {
  emitGameplayCommand,
  GAMEPLAY_COMMANDS,
} from "@/game/events/gameplay-commands";
import { getNextPlayableStageId } from "@/game/state/stage-progress";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import { ResultScreen } from "./ResultScreen";
import { ScreenButton } from "./ScreenPrimitives";
import { startStage } from "./screen-actions";

export const StageCompleteScreen = () => {
  const gameSession = useGameUiStore((state) => state.gameSession);
  const bestCombo = useGameUiStore((state) => state.combo.best);
  const runStats = useGameUiStore((state) => state.runStats);
  const completedStageIds = useGameUiStore(
    (state) => state.stageProgress.completedStageIds,
  );
  const nextStageId = gameSession.selectedStageId
    ? getNextPlayableStageId(gameSession.selectedStageId, completedStageIds)
    : null;

  return (
    <ResultScreen
      actions={
        <div className="grid w-[min(34rem,calc(100vw-3rem))] grid-cols-2 gap-3 max-md:grid-cols-1">
          {nextStageId && (
            <ScreenButton
              autoFocus
              onClick={() => {
                startStage(nextStageId);
              }}
            >
              NEXT STAGE
            </ScreenButton>
          )}
          <ScreenButton
            autoFocus={!nextStageId}
            onClick={() => {
              emitGameplayCommand(
                GAMEPLAY_COMMANDS.RETURN_TO_STAGE_SELECT,
                undefined,
              );
            }}
          >
            STAGE SELECT
          </ScreenButton>
          <ScreenButton
            className="gap-3"
            onClick={() => {
              emitGameplayCommand(GAMEPLAY_COMMANDS.RESTART_GAME, undefined);
            }}
          >
            <RotateCcw className="size-5" />
            RESTART STAGE
          </ScreenButton>
          <ScreenButton
            onClick={() => {
              emitGameplayCommand(GAMEPLAY_COMMANDS.RETURN_TO_MENU, undefined);
            }}
          >
            MAIN MENU
          </ScreenButton>
        </div>
      }
      icon={<Trophy className="size-16" />}
      isTallied
      stats={getStageCompleteStats(gameSession.totalWaves, bestCombo, runStats)}
      title="STAGE COMPLETE"
      tone="success"
    />
  );
};
