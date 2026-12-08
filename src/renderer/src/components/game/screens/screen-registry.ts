import type { ReactNode } from "react";
import { GameOverScreen } from "./GameOverScreen";
import { MainMenuScreen } from "./MainMenuScreen";
import { PauseMenuScreen } from "./PauseMenuScreen";
import { SkillSelectScreen } from "./SkillSelectScreen";
import { StageSelectScreen } from "./StageSelectScreen";
import { StageCompleteScreen } from "./StageCompleteScreen";
import { ArchiveScreen } from "./ArchiveScreen";
import { OptionsScreen } from "./OptionsScreen";

export const OVERLAY_SCREENS = {
  MAIN: "main",
  ARCHIVE: "archive",
  OPTIONS: "options",
  STAGE_SELECT: "stageSelect",
  SKILL_SELECT: "skillSelect",
  PAUSE: "pause",
  GAME_OVER: "gameOver",
  STAGE_COMPLETE: "stageComplete",
} as const;

export type OverlayScreen =
  (typeof OVERLAY_SCREENS)[keyof typeof OVERLAY_SCREENS];
type ScreenComponent = () => ReactNode;

export const SCREEN_COMPONENTS = {
  [OVERLAY_SCREENS.MAIN]: MainMenuScreen,
  [OVERLAY_SCREENS.ARCHIVE]: ArchiveScreen,
  [OVERLAY_SCREENS.OPTIONS]: OptionsScreen,
  [OVERLAY_SCREENS.STAGE_SELECT]: StageSelectScreen,
  [OVERLAY_SCREENS.SKILL_SELECT]: SkillSelectScreen,
  [OVERLAY_SCREENS.PAUSE]: PauseMenuScreen,
  [OVERLAY_SCREENS.GAME_OVER]: GameOverScreen,
  [OVERLAY_SCREENS.STAGE_COMPLETE]: StageCompleteScreen,
} satisfies Record<OverlayScreen, ScreenComponent>;
