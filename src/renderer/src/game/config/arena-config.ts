/**
 * The window size the game is tuned for, where one arena unit is one window
 * pixel. Other windows get the same amount of room in their own shape.
 */
export const ARENA_BASE_WIDTH = 1512;
export const ARENA_BASE_HEIGHT = 949;
/** How much room the arena holds, whatever its shape. See `ArenaBounds`. */
export const ARENA_AREA = ARENA_BASE_WIDTH * ARENA_BASE_HEIGHT;

export const ARENA_BORDER_COLOR = 0x8a96a6;
export const ARENA_BORDER_ALPHA = 0.28;
export const ARENA_BORDER_WIDTH = 2;

export type StarLayerDefinition = {
  textureKey: string;
  starCount: number;
  minRadius: number;
  maxRadius: number;
  minAlpha: number;
  maxAlpha: number;
  /** Constant drift in px per second. Faster layers read as "closer". */
  driftX: number;
  driftY: number;
  /** How strongly the layer shifts against player movement (parallax). */
  parallax: number;
};

export const STAR_TILE_SIZE = 512;
/** Stars are a cool off-white so the only saturated colors on screen are gameplay objects. */
export const STAR_COLOR = "#cfd8e6";

export const STAR_LAYERS = {
  FAR: {
    textureKey: "fx-stars-far",
    starCount: 120,
    minRadius: 0.4,
    maxRadius: 0.9,
    minAlpha: 0.15,
    maxAlpha: 0.45,
    driftX: 0,
    driftY: 6,
    parallax: 0.015
  },
  MID: {
    textureKey: "fx-stars-mid",
    starCount: 40,
    minRadius: 0.8,
    maxRadius: 1.4,
    minAlpha: 0.3,
    maxAlpha: 0.6,
    driftX: 0,
    driftY: 14,
    parallax: 0.04
  },
  NEAR: {
    textureKey: "fx-stars-near",
    starCount: 10,
    minRadius: 1.3,
    maxRadius: 1.7,
    minAlpha: 0.5,
    maxAlpha: 0.8,
    driftX: 0,
    driftY: 28,
    parallax: 0.08
  }
} as const satisfies Record<string, StarLayerDefinition>;

/** Upper bound on frame delta used by ambient motion, so a hitch never teleports stars. */
export const BACKDROP_MAX_DELTA_MS = 50;
/** How quickly the parallax focus catches up to its target (exponential smoothing rate, 1/s). */
export const BACKDROP_FOCUS_FOLLOW_RATE = 4;
