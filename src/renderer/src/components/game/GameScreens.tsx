import { preload } from "react-dom";
import { STAGE_ART, STAGE_SKY } from "@/game/config/stage-select-config";
import { MapFlight } from "./screens/orbit/MapFrame";
import { SilverOrbit } from "./screens/orbit/SilverOrbit";
import { preparePlanets } from "./screens/orbit/StagePlanet";
import "./screens/orbit/main-menu.css";
import { type CSSProperties, useEffect } from "react";
import {
  emitGameplayCommand,
  GAMEPLAY_COMMANDS,
} from "@/game/events/gameplay-commands";
import { LEVEL_UP_INTRO_MS } from "@/game/config/level-up-config";
import { RESULT_SCREEN } from "@/game/config/session-outro-config";
import { cn } from "@/lib/utils";
import { SCREEN_BACKDROP, SCREEN_SCRIM } from "@/game/config/screen-ui-config";
import {
  GAME_SESSION_PHASES,
  type GameSessionPhase,
  isSelectionMap
} from "@/game/state/game-session-state";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import {
  OVERLAY_SCREENS,
  type OverlayScreen,
  SCREEN_COMPONENTS,
} from "./screens/screen-registry";

const SESSION_PHASE_SCREEN_MAP = {
  [GAME_SESSION_PHASES.IDLE]: OVERLAY_SCREENS.MAIN,
  [GAME_SESSION_PHASES.ARCHIVE]: OVERLAY_SCREENS.ARCHIVE,
  [GAME_SESSION_PHASES.STAGE_SELECT]: OVERLAY_SCREENS.STAGE_SELECT,
  [GAME_SESSION_PHASES.LEVEL_SELECT]: OVERLAY_SCREENS.LEVEL_SELECT,
  [GAME_SESSION_PHASES.PLAYING]: OVERLAY_SCREENS.MAIN,
  [GAME_SESSION_PHASES.POPUP]: OVERLAY_SCREENS.MAIN,
  [GAME_SESSION_PHASES.SKILL_SELECT]: OVERLAY_SCREENS.SKILL_SELECT,
  [GAME_SESSION_PHASES.PAUSED]: OVERLAY_SCREENS.PAUSE,
  [GAME_SESSION_PHASES.GAME_OVER]: OVERLAY_SCREENS.GAME_OVER,
  [GAME_SESSION_PHASES.LEVEL_COMPLETE]: OVERLAY_SCREENS.LEVEL_COMPLETE,
} satisfies Record<GameSessionPhase, OverlayScreen>;

/** Options opens on top of these screens and returns to them when closed. */
const OPTIONS_HOST_SCREENS: ReadonlySet<OverlayScreen> = new Set([
  OVERLAY_SCREENS.MAIN,
  OVERLAY_SCREENS.PAUSE
]);

/** Screens that dim the arena gradually so the effect underneath can finish. */
const BACKDROP_FADE_MS_BY_SCREEN: Partial<Record<OverlayScreen, number>> = {
  [OVERLAY_SCREENS.SKILL_SELECT]: LEVEL_UP_INTRO_MS,
  [OVERLAY_SCREENS.GAME_OVER]: RESULT_SCREEN.BACKDROP_FADE_MS,
  [OVERLAY_SCREENS.LEVEL_COMPLETE]: RESULT_SCREEN.BACKDROP_FADE_MS
};

const screenBackdropStyle = {
  background: SCREEN_SCRIM,
  boxShadow: `inset 0 0 ${SCREEN_BACKDROP.SHADOW_BLUR}px rgba(0,0,0,${SCREEN_BACKDROP.SHADOW_OPACITY})`
} satisfies CSSProperties;

/**
 * Only screens shown over a still canvas may blur it. See SCREEN_BACKDROP for
 * why blurring a moving canvas is avoided.
 */
const BLURRED_BACKDROP_SCREENS: ReadonlySet<OverlayScreen> = new Set([
  OVERLAY_SCREENS.PAUSE
]);

const pauseBackdropFilter = `blur(${SCREEN_BACKDROP.PAUSE_BLUR_PX}px)`;

type ScreenBackdropProps = {
  /** Dims the game gradually so an effect underneath stays visible while it ends. */
  fadeInMs?: number;
  isBlurred: boolean;
};

const ScreenBackdrop = ({ fadeInMs, isBlurred }: ScreenBackdropProps) => {
  const style: CSSProperties = { ...screenBackdropStyle };

  if (isBlurred) {
    style.backdropFilter = pauseBackdropFilter;
  }

  if (fadeInMs !== undefined) {
    Object.assign(style, { "--screen-backdrop-fade": `${fadeInMs}ms` });
  }

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0",
        fadeInMs !== undefined && "screen-backdrop--fade"
      )}
      style={style}
    />
  );
};

export const GameScreens = () => {
  const gamePhase = useGameUiStore((state) => state.gameSession.phase);
  const isOptionsOpen = useGameUiStore((state) => state.isOptionsOpen);
  const phaseScreen = SESSION_PHASE_SCREEN_MAP[gamePhase];
  const isShowingOptions = isOptionsOpen && OPTIONS_HOST_SCREENS.has(phaseScreen);
  const activeScreen = isShowingOptions ? OVERLAY_SCREENS.OPTIONS : phaseScreen;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") {
        return;
      }

      if (isShowingOptions) {
        useGameUiStore.getState().closeOptions();
        return;
      }

      if (gamePhase === GAME_SESSION_PHASES.PLAYING) {
        emitGameplayCommand(GAMEPLAY_COMMANDS.PAUSE_GAME, undefined);
        return;
      }

      if (gamePhase === GAME_SESSION_PHASES.PAUSED) {
        emitGameplayCommand(GAMEPLAY_COMMANDS.RESUME_GAME, undefined);
        return;
      }

      if (gamePhase === GAME_SESSION_PHASES.LEVEL_SELECT) {
        useGameUiStore.getState().setGameSessionPhase(GAME_SESSION_PHASES.STAGE_SELECT);
        return;
      }

      if (
        gamePhase === GAME_SESSION_PHASES.ARCHIVE ||
        gamePhase === GAME_SESSION_PHASES.STAGE_SELECT
      ) {
        useGameUiStore.getState().setGameSessionPhase(GAME_SESSION_PHASES.IDLE);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [gamePhase, isShowingOptions]);

  useEffect(() => {
    if (isOptionsOpen && !OPTIONS_HOST_SCREENS.has(phaseScreen)) {
      useGameUiStore.getState().closeOptions();
    }
  }, [isOptionsOpen, phaseScreen]);

  useEffect(preparePlanets, []);

  if (
    gamePhase === GAME_SESSION_PHASES.PLAYING ||
    gamePhase === GAME_SESSION_PHASES.POPUP
  ) {
    return null;
  }

  // Keep the same WebGL context while navigating the title menus.
  // Options opened from Pause should keep the frozen game behind it.
  const mapOpen = isSelectionMap(gamePhase);
  const showOrbit =
    gamePhase === GAME_SESSION_PHASES.IDLE ||
    mapOpen ||
    gamePhase === GAME_SESSION_PHASES.ARCHIVE;
  const ActiveScreen = SCREEN_COMPONENTS[activeScreen];

  if (activeScreen === OVERLAY_SCREENS.MAIN) {
    preload(STAGE_SKY, { as: "image" });
    for (const { planet } of Object.values(STAGE_ART)) {
      preload(planet, { as: "image" });
    }
  }

  return (
    <div
      className="absolute inset-0 overflow-hidden text-zinc-100"
      data-screen-root="true"
      data-screen={activeScreen}
      style={{ zIndex: SCREEN_BACKDROP.Z_INDEX }}
    >
      <ScreenBackdrop
        fadeInMs={BACKDROP_FADE_MS_BY_SCREEN[phaseScreen]}
        isBlurred={BLURRED_BACKDROP_SCREENS.has(phaseScreen)}
        key={phaseScreen}
      />
      {showOrbit && <SilverOrbit paused={mapOpen} />}
      {mapOpen ? <MapFlight><ActiveScreen /></MapFlight> : <ActiveScreen />}
    </div>
  );
};
