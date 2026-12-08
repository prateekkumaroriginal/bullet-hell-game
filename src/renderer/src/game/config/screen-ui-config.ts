import { type RunStats } from "../events/gameplay-events";
import { COMBO_ENABLED } from "./combo-config";
import { MILLISECONDS_PER_SECOND } from "./time-config";

export const GAME_TITLE = "VOID STRIKE";

/**
 * The menu backdrop is a plain dark scrim: the Phaser starfield keeps
 * animating underneath, so menus feel alive at zero extra rendering cost.
 * Most menus skip backdrop-filter blur, because blur over an animating canvas
 * is re-computed every frame and is expensive on integrated GPUs. The pause
 * menu is the exception: GameScene sleeps the Phaser loop while paused, so
 * the canvas is a still frame and the blur is computed once.
 */
export const SCREEN_BACKDROP = {
  Z_INDEX: 20,
  PAUSE_BLUR_PX: 8,
  SCRIM_OPACITY_TOP: 0.45,
  SCRIM_OPACITY_BOTTOM: 0.8,
  SHADOW_BLUR: 180,
  SHADOW_OPACITY: 0.85
} as const;

export const SAVE_ERROR_DIALOG = {
  CORRUPTED_ACTIVE_RUN_MESSAGE: "Saved run could not be loaded.",
} as const;

/**
 * One row on a result screen. The number and its formatting are kept apart so
 * the screen can count up from zero and format every step the same way.
 */
export type ResultStat = {
  label: string;
  value: number;
  format: (value: number) => string;
};

const SECONDS_PER_MINUTE = 60;
const CLOCK_DIGITS = 2;

const formatCount = (value: number): string => String(value);

const formatClock = (totalSeconds: number): string => {
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;

  return `${String(minutes).padStart(CLOCK_DIGITS, "0")}:${String(seconds).padStart(CLOCK_DIGITS, "0")}`;
};

const getRunStatRows = (runStats: RunStats): ResultStat[] => [
  {
    label: "ENEMIES DEFEATED",
    value: runStats.enemiesDefeated,
    format: formatCount
  },
  {
    label: "TIME",
    value: Math.floor(runStats.elapsedMs / MILLISECONDS_PER_SECOND),
    format: formatClock
  }
];

const getComboStats = (bestCombo: number): ResultStat[] =>
  COMBO_ENABLED
    ? [{ label: "BEST COMBO", value: bestCombo, format: (value) => `x${value}` }]
    : [];

export const getGameOverStats = (
  currentWave: number,
  totalWaves: number,
  bestCombo: number,
  runStats: RunStats
): ResultStat[] => [
  {
    label: "WAVES REACHED",
    value: currentWave,
    format: (value) => `${value}/${totalWaves}`
  },
  ...getRunStatRows(runStats),
  ...getComboStats(bestCombo)
];

export const getStageCompleteStats = (
  totalWaves: number,
  bestCombo: number,
  runStats: RunStats
): ResultStat[] => [
  {
    label: "WAVES CLEARED",
    value: totalWaves,
    format: (value) => `${value}/${totalWaves}`
  },
  ...getRunStatRows(runStats),
  ...getComboStats(bestCombo)
];
