import { COMBO_ENABLED } from "./combo-config";

export const GAME_TITLE = "VOID STRIKE";

/**
 * The menu backdrop is a plain dark scrim: the Phaser starfield keeps
 * animating underneath, so menus feel alive at zero extra rendering cost.
 * No backdrop-filter blur, because blur over an animating canvas is
 * re-computed every frame and is expensive on integrated GPUs.
 */
export const SCREEN_BACKDROP = {
  Z_INDEX: 20,
  SCRIM_OPACITY_TOP: 0.45,
  SCRIM_OPACITY_BOTTOM: 0.8,
  SHADOW_BLUR: 180,
  SHADOW_OPACITY: 0.85
} as const;

export const SAVE_ERROR_DIALOG = {
  CORRUPTED_ACTIVE_RUN_MESSAGE: "Saved run could not be loaded.",
} as const;

export type ResultStat = readonly [label: string, value: string];

const getComboStats = (bestCombo: number): ResultStat[] =>
  COMBO_ENABLED ? [["BEST COMBO", `x${bestCombo}`]] : [];

export const getGameOverStats = (
  currentWave: number,
  totalWaves: number,
  bestCombo: number
): ResultStat[] => [
  ["WAVES REACHED", `${currentWave}/${totalWaves}`],
  ...getComboStats(bestCombo)
];

export const getStageCompleteStats = (
  totalWaves: number,
  bestCombo: number
): ResultStat[] => [
  ["STAGE CLEAR", "100%"],
  ["WAVES CLEARED", `${totalWaves}/${totalWaves}`],
  ...getComboStats(bestCombo)
];
