/**
 * Tuning for the short "outro" that plays in the arena after a run ends and
 * before its result screen appears, and for how that screen then arrives.
 *
 * Both the Phaser scene and the React screens read these values, so the
 * arena effect and the screen entrance stay in step.
 */

/** Stage cleared: leftover orbs fly into the ship, then it flares. */
export const STAGE_COMPLETE_OUTRO = {
  /** Total time from the last wave ending to the result screen showing. */
  DURATION_MS: 1250,
  /** How long one orb takes to reach the ship. */
  ORB_FLIGHT_MS: 520,
  /** The last orb sets off this long after the first, so they arrive as a stream. */
  ORB_STAGGER_SPREAD_MS: 260,
  /** When the ship flares; matches the last orb arriving. */
  FLARE_AT_MS: 780,
  /** How much larger the ship gets at the peak of the flare (0.45 = 45%). */
  SHIP_SURGE_SCALE: 0.45,
  FLARE_PARTICLE_COUNT: 48
} as const;

/** Ship destroyed: burst, then the arena loses its colour. */
export const GAME_OVER_OUTRO = {
  /** Total time from the killing hit to the result screen showing. */
  DURATION_MS: 1600,
  SHAKE_MS: 420,
  SHAKE_INTENSITY: 0.022,
  DEBRIS_PARTICLE_COUNT: 44,
  /** Colour starts draining this long after the burst, once it has been seen. */
  DESATURATE_DELAY_MS: 240,
  /** How dark the arena gets when fully drained (1 = unchanged brightness). */
  DESATURATED_BRIGHTNESS: 0.6
} as const;

/** Entrance timing for the result screens themselves. */
export const RESULT_SCREEN = {
  BACKDROP_FADE_MS: 450,
  /** Delay before the first stat row appears, leaving the title a beat alone. */
  FIRST_ROW_DELAY_MS: 450,
  /** Gap between stat rows when they simply fade in (game over). */
  ROW_STAGGER_MS: 110,
  /** Gap between stat rows when each one counts up (stage complete). */
  TALLY_ROW_STAGGER_MS: 380,
  /** A row's number starts counting this long after the row appears. */
  COUNT_UP_DELAY_MS: 120,
  COUNT_UP_MS: 450,
  /** The buttons arrive this long after the last row. */
  ACTIONS_DELAY_MS: 160
} as const;
