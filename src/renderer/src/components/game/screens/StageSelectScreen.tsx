import { useEffect } from "react";
import { Check, Lock } from "lucide-react";
import { STAGE_DEFINITIONS } from "@/game/config/stage-config";
import { loadProfileSave } from "@/game/save/profile-save-service";
import { GAME_SESSION_PHASES } from "@/game/state/game-session-state";
import {
  getClearedLevelCount,
  isStageCompleted,
  isStageUnlocked
} from "@/game/state/stage-progress";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import { ScreenButton, ScreenFrame, ScreenMenuGrid, ScreenTitle } from "./ScreenPrimitives";

const STAGE_NUMBER_DIGITS = 2;

export const StageSelectScreen = () => {
  const clearedLevelIds = useGameUiStore((state) => state.stageProgress.clearedLevelIds);
  const setClearedLevelIds = useGameUiStore((state) => state.setClearedLevelIds);
  const openLevelSelect = useGameUiStore((state) => state.openLevelSelect);
  const levelSelectStageId = useGameUiStore((state) => state.levelSelectStageId);
  const setGameSessionPhase = useGameUiStore((state) => state.setGameSessionPhase);

  useEffect(() => {
    let isMounted = true;

    void loadProfileSave().then((result) => {
      if (!isMounted || !result.ok) {
        return;
      }

      setClearedLevelIds(result.save.clearedStageIds);
    });

    return () => {
      isMounted = false;
    };
  }, [setClearedLevelIds]);

  return (
    <ScreenFrame className="orbit-menu stage-select">
      <div className="orbit-menu__stack">
        <ScreenTitle>STAGE SELECT</ScreenTitle>

        <ScreenMenuGrid className="orbit-menu__rows">
          {STAGE_DEFINITIONS.map((stage) => {
            const isCompleted = isStageCompleted(stage, clearedLevelIds);
            const isUnlocked = isStageUnlocked(stage, clearedLevelIds);

            return (
              <ScreenButton
                autoFocus={stage.id === levelSelectStageId}
                className="justify-between text-left"
                disabled={!isUnlocked}
                key={stage.id}
                onClick={() => {
                  openLevelSelect(stage.id);
                }}
              >
                <span className="flex min-w-0 items-baseline gap-5">
                  <span className="stage-select__number tabular-nums">
                    {String(stage.order).padStart(STAGE_NUMBER_DIGITS, "0")}
                  </span>
                  <span className="truncate">{stage.name}</span>
                </span>
                <span className="stage-select__status">
                  {getClearedLevelCount(stage, clearedLevelIds)}/{stage.levels.length} levels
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
