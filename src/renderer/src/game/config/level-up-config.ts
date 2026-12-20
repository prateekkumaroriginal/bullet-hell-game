/**
 * Time between reaching a new level and the skill cards appearing.
 *
 * Both sides of the app read this one value so they stay in step:
 * - Phaser swells the ship over this long (the rest of the world is frozen).
 * - React shows the warp streaks and "RANK n" for this long before the cards
 *   fly out of the ship.
 */
export const LEVEL_UP_INTRO_MS = 1100;

/** How much larger the ship gets at the peak of its level-up surge (0.3 = 30%). */
export const LEVEL_UP_SURGE_SCALE = 0.3;

/** Where the intro starts from if the game did not report a ship position. */
export const LEVEL_UP_DEFAULT_ORIGIN = { xRatio: 0.5, yRatio: 0.5 } as const;
