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

/** A win and a loss share one result screen but arrive at different speeds. */
export type ResultTone = "success" | "danger";

/**
 * Entrance timing for the result screens themselves. Values keyed by tone
 * differ on purpose: a win snaps in, a loss arrives slowly.
 */
export const RESULT_SCREEN = {
  BACKDROP_FADE_MS: 450,
  /** How long the title band takes to slide across the screen. */
  TICKER_ENTER_MS: { success: 450, danger: 1000 },
  /** How long the scrolling title takes to move by one repeat of itself. */
  TICKER_MS_PER_REPEAT: { success: 4400, danger: 12000 },
  /**
   * How many times the title repeats in each half of the scrolling track.
   * One half must be wider than the widest window, or a gap would scroll in.
   */
  TICKER_REPEAT_COUNT: 8,
  /** Delay before the big stat appears, leaving the band a beat alone. */
  HERO_DELAY_MS: { success: 450, danger: 950 },
  /**
   * Each stat gets this long to itself before the next one appears. Keep it
   * above COUNT_UP_DELAY_MS + COUNT_UP_MS so two numbers never count at once.
   */
  STAT_TURN_MS: 600,
  /** A number starts counting this long after its stat appears. */
  COUNT_UP_DELAY_MS: 100,
  COUNT_UP_MS: 450,
  /** The buttons arrive this long after the last stat has had its turn. */
  ACTIONS_DELAY_MS: 50
} as const satisfies Record<string, number | Record<ResultTone, number>>;
