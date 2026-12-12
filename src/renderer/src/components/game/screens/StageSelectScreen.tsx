import { useEffect } from "react";
import { Check, Lock } from "lucide-react";
import { STAGE_DEFINITIONS } from "@/game/config/stage-config";
import { loadProfileSave } from "@/game/save/profile-save-service";
import { GAME_SESSION_PHASES } from "@/game/state/game-session-state";
import { isStageCompleted, isStageUnlocked } from "@/game/state/stage-progress";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import { ScreenButton, ScreenFrame, ScreenMenuGrid, ScreenTitle } from "./ScreenPrimitives";
import { startStage } from "./screen-actions";

const STAGE_NUMBER_DIGITS = 2;

export const StageSelectScreen = () => {
  const completedStageIds = useGameUiStore((state) => state.stageProgress.completedStageIds);
  const setCompletedStageIds = useGameUiStore((state) => state.setCompletedStageIds);
  const setGameSessionPhase = useGameUiStore((state) => state.setGameSessionPhase);

  useEffect(() => {
    let isMounted = true;

    void loadProfileSave().then((result) => {
      if (!isMounted || !result.ok) {
        return;
      }

      setCompletedStageIds(result.save.clearedStageIds);
    });

    return () => {
      isMounted = false;
    };
  }, [setCompletedStageIds]);

  return (
    <ScreenFrame className="orbit-menu stage-select">
      <div className="orbit-menu__stack">
        <ScreenTitle>STAGE SELECT</ScreenTitle>

        <ScreenMenuGrid className="orbit-menu__rows">
          {STAGE_DEFINITIONS.map((stage) => {
            const isCompleted = isStageCompleted(stage.id, completedStageIds);
            const isUnlocked = isStageUnlocked(stage, completedStageIds);

            return (
              <ScreenButton
                autoFocus={stage.order === 1}
                className="justify-between text-left"
                disabled={!isUnlocked}
                key={stage.id}
                onClick={() => {
                  startStage(stage.id);
                }}
              >
                <span className="flex min-w-0 items-baseline gap-5">
                  <span className="stage-select__number tabular-nums">
                    {String(stage.order).padStart(STAGE_NUMBER_DIGITS, "0")}
                  </span>
                  <span className="truncate">{stage.name}</span>
                </span>
                <span className="stage-select__status">
                  {stage.waves.length} waves
                  {isCompleted && <Check aria-label="Completed" />}
                  {!isUnlocked && <Lock aria-label="Locked" />}
                </span>
              </ScreenButton>
            );
          })}
        </ScreenMenuGrid>

        <ScreenButton
          className="orbit-menu__back"
          onClick={() => {
            setGameSessionPhase(GAME_SESSION_PHASES.IDLE);
          }}
        >
          MAIN MENU
        </ScreenButton>
      </div>
    </ScreenFrame>
  );
};
