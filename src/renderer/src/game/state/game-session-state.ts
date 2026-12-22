import {
  DEFAULT_LEVEL_ID,
  getLevelDefinition,
  type LevelId
} from "../config/stage-config";

export const INITIAL_WAVE_NUMBER = 1;
const DEFAULT_LEVEL_TOTAL_WAVES = getLevelDefinition(DEFAULT_LEVEL_ID).waves.length;

export const GAME_SESSION_PHASES = {
  IDLE: "idle",
  ARCHIVE: "archive",
  STAGE_SELECT: "stageSelect",
  LEVEL_SELECT: "levelSelect",
  PLAYING: "playing",
  POPUP: "popup",
  SKILL_SELECT: "skillSelect",
  PAUSED: "paused",
  GAME_OVER: "gameOver",
  LEVEL_COMPLETE: "levelComplete",
} as const;

export type GameSessionPhase =
  (typeof GAME_SESSION_PHASES)[keyof typeof GAME_SESSION_PHASES];

export const isSelectionMap = (phase: GameSessionPhase) =>
  phase === GAME_SESSION_PHASES.STAGE_SELECT || phase === GAME_SESSION_PHASES.LEVEL_SELECT;

export type GameSessionState = {
  phase: GameSessionPhase;
  selectedLevelId: LevelId | null;
  currentWave: number;
  totalWaves: number;
};

export const INITIAL_GAME_SESSION_STATE: GameSessionState = {
  phase: GAME_SESSION_PHASES.IDLE,
  selectedLevelId: null,
  currentWave: INITIAL_WAVE_NUMBER,
  totalWaves: DEFAULT_LEVEL_TOTAL_WAVES,
};
