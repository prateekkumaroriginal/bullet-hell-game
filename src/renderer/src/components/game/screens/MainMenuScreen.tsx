import { useEffect, useState } from "react";
import { PLAYER_TEXTURE_URL } from "@/game/config/player-config";
import {
  GAME_TITLE,
  SAVE_ERROR_DIALOG,
} from "@/game/config/screen-ui-config";
import { GAME_SESSION_PHASES } from "@/game/state/game-session-state";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import {
  clearCorruptedActiveRunSave,
  resolveContinueTarget,
  type ContinueTarget,
} from "@/game/save/continue-target-service";
import {
  ScreenButton,
  ScreenFrame,
  ScreenMenuGrid,
} from "./ScreenPrimitives";
import { continueActiveRun, quitToDesktop, startStage } from "./screen-actions";

const TITLE_WORD_SEPARATOR = " ";
const [TITLE_FIRST_WORD, ...TITLE_REMAINING_WORDS] =
  GAME_TITLE.split(TITLE_WORD_SEPARATOR);
const MENU_BUTTON_CLASS_NAME = "justify-start text-xl";

export const MainMenuScreen = () => {
  const [continueTarget, setContinueTarget] = useState<ContinueTarget | null>(null);
  const setGameSessionPhase = useGameUiStore(
    (state) => state.setGameSessionPhase,
  );

  useEffect(() => {
    let isMounted = true;

    void resolveContinueTarget().then((result) => {
      if (!isMounted) {
        return;
      }

      setContinueTarget(result.ok ? result.target : null);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleContinue = async () => {
    const result = await resolveContinueTarget();

    if (result.ok) {
      if (result.target.kind === "activeRun") {
        continueActiveRun(result.target.save);
        return;
      }

      startStage(result.target.selectedStageId);
      return;
    }

    if (result.reason === "invalid") {
      window.alert(SAVE_ERROR_DIALOG.CORRUPTED_ACTIVE_RUN_MESSAGE);
      await clearCorruptedActiveRunSave();
      const nextResult = await resolveContinueTarget();

      setContinueTarget(nextResult.ok ? nextResult.target : null);
      return;
    }

    setContinueTarget(null);
  };

  const openOptions = useGameUiStore((state) => state.openOptions);
  const canContinue = continueTarget !== null;

  return (
    <ScreenFrame className="flex items-center justify-between gap-10 overflow-hidden px-[9vw] max-md:justify-center max-md:px-6">
      <div className="flex flex-col gap-12">
        <h1 className="flex flex-col text-[8.5rem] font-bold uppercase italic leading-[0.82] tracking-[0.01em] text-[var(--game-ink)] max-lg:text-8xl max-md:text-6xl">
          <span className="game-logo__outline">{TITLE_FIRST_WORD}</span>
          <span>{TITLE_REMAINING_WORDS.join(TITLE_WORD_SEPARATOR)}</span>
          <span className="h-2.5 w-32 -skew-x-12 bg-[var(--game-accent)] max-md:h-1.5 max-md:w-20" />
        </h1>
        <ScreenMenuGrid variant="main">
          {canContinue && (
            <ScreenButton
              autoFocus
              className={MENU_BUTTON_CLASS_NAME}
              onClick={handleContinue}
            >
              CONTINUE
            </ScreenButton>
          )}
          <ScreenButton
            autoFocus={!canContinue}
            className={MENU_BUTTON_CLASS_NAME}
            onClick={() => {
              setGameSessionPhase(GAME_SESSION_PHASES.STAGE_SELECT);
            }}
          >
            PLAY
          </ScreenButton>
          <ScreenButton
            className={MENU_BUTTON_CLASS_NAME}
            onClick={() => {
              setGameSessionPhase(GAME_SESSION_PHASES.ARCHIVE);
            }}
          >
            ARCHIVE
          </ScreenButton>
          <ScreenButton className={MENU_BUTTON_CLASS_NAME} onClick={openOptions}>
            OPTIONS
          </ScreenButton>
          <ScreenButton className={MENU_BUTTON_CLASS_NAME} onClick={quitToDesktop}>
            QUIT
          </ScreenButton>
        </ScreenMenuGrid>
      </div>
      <img
        alt=""
        aria-hidden="true"
        className="menu-hero-ship size-[min(30rem,38vw)] shrink-0 max-md:hidden"
        draggable={false}
        src={PLAYER_TEXTURE_URL}
      />
    </ScreenFrame>
  );
};
