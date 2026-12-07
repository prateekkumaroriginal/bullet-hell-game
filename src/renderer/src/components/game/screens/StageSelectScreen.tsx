import { useEffect } from "react";
import { Check, Lock, Play } from "lucide-react";
import { STAGE_DEFINITIONS } from "@/game/config/stage-config";
import { loadProfileSave } from "@/game/save/profile-save-service";
import { GAME_SESSION_PHASES } from "@/game/state/game-session-state";
import {
  isStageCompleted,
  isStageUnlocked,
} from "@/game/state/stage-progress";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import {
  ScreenButton,
  ScreenCenter,
  ScreenMenuGrid,
  ScreenTitle,
} from "./ScreenPrimitives";
import { startStage } from "./screen-actions";

const STAGE_NUMBER_DIGITS = 2;

export const StageSelectScreen = () => {
  const completedStageIds = useGameUiStore(
    (state) => state.stageProgress.completedStageIds,
  );
  const setCompletedStageIds = useGameUiStore(
    (state) => state.setCompletedStageIds,
  );
  const setGameSessionPhase = useGameUiStore(
    (state) => state.setGameSessionPhase,
  );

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
    <ScreenCenter>
      <div className="flex flex-col items-center gap-8">
        <ScreenTitle>STAGE SELECT</ScreenTitle>

        <ScreenMenuGrid className="w-[min(34rem,calc(100vw-3rem))]">
          {STAGE_DEFINITIONS.map((stage) => {
            const isCompleted = isStageCompleted(stage.id, completedStageIds);
            const isUnlocked = isStageUnlocked(stage, completedStageIds);

            return (
              <ScreenButton
                autoFocus={stage.order === 1}
                className="h-16 justify-between text-left disabled:opacity-35"
                disabled={!isUnlocked}
                key={stage.id}
                onClick={() => {
                  startStage(stage.id);
                }}
              >
                <span className="flex min-w-0 items-baseline gap-5">
                  <span className="text-3xl tabular-nums text-zinc-500 group-hover/button:text-black/45 group-focus/button:text-black/45">
                    {String(stage.order).padStart(STAGE_NUMBER_DIGITS, "0")}
                  </span>
                  <span className="truncate text-2xl">{stage.name}</span>
                </span>
                {isCompleted ? (
                  <Check className="size-6 shrink-0 text-[var(--game-accent)] group-hover/button:text-black group-focus/button:text-black" />
                ) : isUnlocked ? (
                  <Play className="size-6 shrink-0 fill-current" />
                ) : (
                  <Lock className="size-5 shrink-0 text-zinc-500" />
                )}
              </ScreenButton>
            );
          })}
        </ScreenMenuGrid>

        <ScreenButton
          className="w-[min(16rem,calc(100vw-3rem))]"
          onClick={() => {
            setGameSessionPhase(GAME_SESSION_PHASES.IDLE);
          }}
        >
          MAIN MENU
        </ScreenButton>
      </div>
    </ScreenCenter>
  );
};
