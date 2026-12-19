import { GAME_DESIGN_HEIGHT, GAME_DESIGN_WIDTH } from "./game-window-config";

/**
 * One "design pixel" of the announcements, as a CSS length. They are laid out
 * for the 1280x720 design size and measured against their container, so they
 * grow and shrink with the window while the proportions stay the same.
 */
export const ANNOUNCEMENT_UNIT = `min(100cqw / ${GAME_DESIGN_WIDTH}, 100cqh / ${GAME_DESIGN_HEIGHT})`;

/** Sizes of the boss name, in design pixels. */
const BOSS_NAME_MAX_FONT_SIZE = 180;
const BOSS_NAME_MAX_WIDTH = 580;
/** Average width of an uppercase Anton letter, as a fraction of the font size. */
const ANTON_LETTER_WIDTH_RATIO = 0.47;

/** Largest size at which a boss name still fits beside the boss's picture. */
export const getBossNameFontSize = (name: string): number =>
  Math.min(
    BOSS_NAME_MAX_FONT_SIZE,
    Math.floor(BOSS_NAME_MAX_WIDTH / (name.length * ANTON_LETTER_WIDTH_RATIO))
  );

export type SpeedStreakDefinition = {
  /** Distance from the top of the slash, in percent of its height. */
  topPercent: number;
  /** A negative delay starts the streak part-way through, so they never line up. */
  delayMs: number;
};

export const BOSS_SPEED_STREAKS = [
  { topPercent: 12, delayMs: 0 },
  { topPercent: 34, delayMs: -290 },
  { topPercent: 68, delayMs: -600 },
  { topPercent: 88, delayMs: -140 }
] as const satisfies readonly SpeedStreakDefinition[];
