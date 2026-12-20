import { Check, Lock } from "lucide-react";
import { getStageDefinition } from "@/game/config/stage-config";
import { GAME_SESSION_PHASES } from "@/game/state/game-session-state";
import { isLevelCleared, isLevelUnlocked } from "@/game/state/stage-progress";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import { ScreenButton, ScreenFrame, ScreenMenuGrid, ScreenTitle } from "./ScreenPrimitives";
import { startLevel } from "./screen-actions";

/** The levels of one stage. The stage select and the result screen open it. */
export const LevelSelectScreen = () => {
  const stage = getStageDefinition(useGameUiStore((state) => state.levelSelectStageId));
  const clearedLevelIds = useGameUiStore((state) => state.stageProgress.clearedLevelIds);
  const setGameSessionPhase = useGameUiStore((state) => state.setGameSessionPhase);
  // Start on the level to play next, or on the first one in a finished stage.
  const nextLevel =
    stage.levels.find((level) => !isLevelCleared(level, clearedLevelIds)) ??
    stage.levels[0];

  return (
    <ScreenFrame className="orbit-menu stage-select">
      <div className="orbit-menu__stack">
        <ScreenTitle>{stage.name}</ScreenTitle>

        <ScreenMenuGrid className="orbit-menu__rows">
          {stage.levels.map((level) => {
            const isUnlocked = isLevelUnlocked(level, clearedLevelIds);

            return (
              <ScreenButton
                autoFocus={level === nextLevel}
                className="justify-between text-left"
                disabled={!isUnlocked}
                key={level.id}
                onClick={() => {
                  startLevel(level.id);
                }}
              >
                <span className="tabular-nums">Level {level.number}</span>
                <span className="stage-select__status">
                  {level.isBossLevel ? "Boss" : `${level.waves.length} waves`}
                  {isLevelCleared(level, clearedLevelIds) && <Check aria-label="Cleared" />}
                  {!isUnlocked && <Lock aria-label="Locked" />}
                </span>
              </ScreenButton>
            );
          })}
        </ScreenMenuGrid>

        <ScreenButton
          className="orbit-menu__back"
          onClick={() => {
            setGameSessionPhase(GAME_SESSION_PHASES.STAGE_SELECT);
          }}
        >
          STAGE SELECT
        </ScreenButton>
      </div>
    </ScreenFrame>
  );
};
