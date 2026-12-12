import { ENEMY_BULLET_FX_COLOR } from "./enemy-bullet-config";
import {
  BOSS_SPAWN_TELEGRAPH_MS,
  ENEMY_SPAWN_TELEGRAPH_MS,
  ENEMY_TYPE_IDS,
  type EnemyTypeId
} from "./enemy-config";

/**
 * Visual-only tuning. Nothing in this file changes gameplay outcomes, so it is
 * safe to tweak while play-testing "feel" without touching balance.
 */

export const PHASE_ECHO = {
  SILVER: [0x546984, 0x7b96b6, 0xacbfd7, 0xd7e6fa, 0xeff8ff, 0xffffff],
  INTERVAL_MS: 28,
  MIN_SPACING_PX: 8,
  FADE_MS: 320,
  ALPHA: 0.85,
  SILHOUETTE_MIX: 0.6,
  TEXTURE_SIZE: 128,
  WAKE_SIZE: 78,
  WAKE_ALPHA: 0.6,
  WAKE_COLOR: 0xacc5e6
} as const;

export const FX_TEXTURE_KEYS = {
  ECHO: "fx-silver-echo",
  WAKE: "fx-silver-wake",
  SPARK: "fx-spark",
  GLOW: "fx-glow",
  RING: "fx-ring",
  GEM: "fx-gem",
  CROSS: "fx-cross",
  LANE: "fx-lane"
} as const;

export const FX_TEXTURE_SIZES = {
  SPARK: 32,
  GLOW: 128,
  RING: 128,
  RING_LINE_WIDTH: 6,
  RING_GLOW_BLUR: 10,
  GEM: 32,
  CROSS: 48,
  LANE: 32
} as const;

/** Render order. Higher draws on top. */
export const FX_DEPTHS = {
  BACKDROP_STARS: -20,
  BACKDROP_BORDER: -10,
  ORBS: 5,
  ENEMY_LUNGE_LANE: 8,
  ENEMIES: 10,
  RINGS: 15,
  ENEMY_CHARGE: 16,
  THRUSTER: 18,
  PLAYER: 20,
  BULLETS: 25,
  ENEMY_BULLETS: 27,
  PARTICLES: 30,
  RETICLE: 40
} as const;

export type EnemyFxPalette = {
  primary: number;
  secondary: number;
};

export const ENEMY_FX_PALETTES = {
  [ENEMY_TYPE_IDS.CHASER]: { primary: 0xff4a2a, secondary: 0xffc2a0 },
  [ENEMY_TYPE_IDS.RUSHER]: { primary: 0xffb020, secondary: 0xfff2b0 },
  [ENEMY_TYPE_IDS.TANK]: { primary: 0x9b5cff, secondary: 0x6ff3ff },
  [ENEMY_TYPE_IDS.GUNNER]: { primary: 0xff3fa4, secondary: 0xffc1e3 },
  [ENEMY_TYPE_IDS.PULSAR]: { primary: 0x3d6bff, secondary: 0xa9c0ff },
  [ENEMY_TYPE_IDS.WARDEN]: { primary: 0xff2d3d, secondary: 0xffb0a8 },
  [ENEMY_TYPE_IDS.BASTION]: { primary: 0xa24dff, secondary: 0xe0c2ff },
  [ENEMY_TYPE_IDS.CINDER]: { primary: 0xff8a1f, secondary: 0xffe0a3 },
  [ENEMY_TYPE_IDS.VOID_HEART]: { primary: 0xff3df0, secondary: 0xffd6fb }
} as const satisfies Record<EnemyTypeId, EnemyFxPalette>;

/** Larger enemies get bigger explosions; scale is relative to this radius. */
export const FX_REFERENCE_ENEMY_RADIUS = 18;

export const ENEMY_HIT_FLASH_MS = 70;
export const ENEMY_HIT_FLASH_COLOR = 0xffffff;
export const ENEMY_HIT_SPARK_COUNT = 5;

export const EXPLOSION_FX = {
  BASE_PARTICLE_COUNT: 22,
  MAX_PARTICLE_COUNT: 48,
  SPEED_MIN: 90,
  SPEED_MAX: 430,
  LIFESPAN_MIN_MS: 280,
  LIFESPAN_MAX_MS: 680,
  SCALE_START: 1.1,
  SCALE_END: 0,
  MAX_ALIVE_PARTICLES: 800
} as const;

/** A single big additive glow that pops at the center of each kill. */
export const KILL_FLASH_FX = {
  LIFESPAN_MS: 180,
  SCALE_START: 0.9,
  SCALE_END: 0,
  ALPHA_START: 0.95,
  MAX_ALIVE_PARTICLES: 48
} as const;

export const SPARK_FX = {
  SPEED_MIN: 80,
  SPEED_MAX: 260,
  LIFESPAN_MIN_MS: 120,
  LIFESPAN_MAX_MS: 260,
  SCALE_START: 0.45,
  SCALE_END: 0,
  MAX_ALIVE_PARTICLES: 300
} as const;

export const RING_POOL_SIZE = 32;

export type RingFxPreset = {
  durationMs: number;
  startScale: number;
  endScale: number;
  startAlpha: number;
  /** Most rings fade out (0). A warning ring instead gets stronger as it closes. */
  endAlpha: number;
};

/** Ring texture is RING px wide, so scale 1 = 128px diameter. */
export const RING_FX_PRESETS = {
  /**
   * Closes in on a boss that is pulling the player. It starts invisible and
   * far out, so what the eye follows is the inward motion.
   */
  BOSS_PULL: {
    durationMs: 1000,
    startScale: 2.2,
    endScale: 0.6,
    startAlpha: 0,
    endAlpha: 0.35
  },
  /** Kicked out behind an enemy as it launches a lunge. */
  ENEMY_LUNGE: {
    durationMs: 320,
    startScale: 0.5,
    endScale: 1.5,
    startAlpha: 0.9,
    endAlpha: 0
  },
  ENEMY_DEATH: {
    durationMs: 380,
    startScale: 0.15,
    endScale: 1.15,
    startAlpha: 1,
    endAlpha: 0
  },
  /** Closes in on the spot where an enemy is about to appear. */
  ENEMY_SPAWN_WARNING: {
    durationMs: ENEMY_SPAWN_TELEGRAPH_MS,
    startScale: 0.95,
    endScale: 0.3,
    startAlpha: 0.4,
    endAlpha: 1
  },
  /** The same closing ring, stretched over a boss's longer announcement. */
  BOSS_SPAWN_WARNING: {
    durationMs: BOSS_SPAWN_TELEGRAPH_MS,
    startScale: 1.1,
    endScale: 0.3,
    startAlpha: 0.45,
    endAlpha: 1
  },
  /** Shockwave when a boss changes phase. */
  BOSS_PHASE_CHANGE: {
    durationMs: 620,
    startScale: 0.3,
    endScale: 2.4,
    startAlpha: 1,
    endAlpha: 0
  },
  /** The big one: a boss going down. Played several times, staggered by size. */
  BOSS_DEATH: {
    durationMs: 900,
    startScale: 0.2,
    endScale: 2.1,
    startAlpha: 1,
    endAlpha: 0
  },
  /** A quick outward pop the moment the enemy becomes solid. */
  ENEMY_SPAWN: {
    durationMs: 240,
    startScale: 0.3,
    endScale: 0.7,
    startAlpha: 0.8,
    endAlpha: 0
  },
  HEALTH_COLLECTED: {
    durationMs: 380,
    startScale: 0.3,
    endScale: 1.6,
    startAlpha: 0.9,
    endAlpha: 0
  },
  PLAYER_DAMAGE: {
    durationMs: 420,
    startScale: 0.3,
    endScale: 2.2,
    startAlpha: 0.9,
    endAlpha: 0
  },
  LEVEL_UP: {
    durationMs: 700,
    startScale: 0.4,
    endScale: 4.2,
    startAlpha: 1,
    endAlpha: 0
  },
  LEVEL_UP_CORE: {
    durationMs: 420,
    startScale: 0.2,
    endScale: 2.2,
    startAlpha: 1,
    endAlpha: 0
  }
} as const satisfies Record<string, RingFxPreset>;

export const BOSS_FX = {
  /** Rings in the death shockwave, each larger than the last. */
  DEATH_RING_COUNT: 3,
  DEATH_RING_SCALE_STEP: 0.3,
  /** Extra explosion bursts scattered over the hull. */
  DEATH_BURST_COUNT: 5,
  DEATH_FLASH_COLOR: 0xffffff
} as const;

export const CAMERA_SHAKE = {
  BOSS_PHASE_MS: 260,
  BOSS_PHASE_INTENSITY: 0.008,
  BOSS_DEATH_MS: 700,
  BOSS_DEATH_INTENSITY: 0.016,
  ENEMY_DEATH_MS: 90,
  ENEMY_DEATH_INTENSITY: 0.0025,
  LARGE_ENEMY_DEATH_INTENSITY: 0.006,
  PLAYER_DAMAGE_MS: 220,
  PLAYER_DAMAGE_INTENSITY: 0.012
} as const;

/** Radius at which an enemy counts as "large" for heavier feedback. */
export const LARGE_ENEMY_RADIUS = 30;

export const PLAYER_FX = {
  COLOR: 0x5dff17,
  ACCENT_COLOR: 0xc8ff3d,
  DAMAGE_COLOR: 0xff3355,
  DAMAGE_PARTICLE_COUNT: 22,
  INVULNERABLE_BLINK_INTERVAL_MS: 70,
  INVULNERABLE_MIN_ALPHA: 0.25
} as const;

/**
 * A soft glow that swells outward and fades. Used where a hard-edged ring
 * would be too loud: the stage-clear flare and the ship's destruction.
 * Glow texture is GLOW px wide, so scale 1 = 128px diameter.
 */
export const BLOOM_FX = {
  LIFESPAN_MS: 620,
  SCALE_START: 0.8,
  SCALE_END: 6.5,
  ALPHA_START: 0.5,
  MAX_ALIVE_PARTICLES: 4
} as const;

/** Fast sparks thrown out by the ship when a stage is cleared. */
export const STAGE_CLEAR_FX = {
  COLOR: 0xc8ff3d,
  SPARK_SPEED_MIN: 260,
  SPARK_SPEED_MAX: 780,
  SPARK_LIFESPAN_MIN_MS: 320,
  SPARK_LIFESPAN_MAX_MS: 720,
  SPARK_SCALE_START: 0.7,
  SPARK_MAX_ALIVE_PARTICLES: 96
} as const;

/** The ship breaking apart: slower, longer-lived pieces than a normal burst. */
export const PLAYER_DEATH_FX = {
  DEBRIS_SPEED_MIN: 110,
  DEBRIS_SPEED_MAX: 520,
  DEBRIS_LIFESPAN_MIN_MS: 500,
  DEBRIS_LIFESPAN_MAX_MS: 1150,
  DEBRIS_SCALE_START: 0.95,
  DEBRIS_MAX_ALIVE_PARTICLES: 96,
  /** One large soft glow at the ship, instead of flashing the whole screen. */
  FLASH_LIFESPAN_MS: 340,
  FLASH_SCALE_START: 5.5,
  FLASH_ALPHA_START: 0.9
} as const;

export const THRUSTER_FX = {
  COLOR_START: 0x7dffe9,
  COLOR_END: 0x2a6bff,
  FREQUENCY_MS: 16,
  LIFESPAN_MS: 260,
  SPEED_MIN: 10,
  SPEED_MAX: 40,
  SCALE_START: 0.55,
  SCALE_END: 0,
  ALPHA_START: 0.7,
  MAX_ALIVE_PARTICLES: 64,
  /** Movement below this many px per frame is treated as "idle". */
  MOVING_EPSILON_PX: 0.25
} as const;

export const MUZZLE_FX = {
  PARTICLE_COUNT: 6,
  SPREAD_DEGREES: 28,
  SPEED_MIN: 120,
  SPEED_MAX: 340,
  LIFESPAN_MS: 140,
  SCALE_START: 0.5,
  MAX_ALIVE_PARTICLES: 120
} as const;

/**
 * The glow that swells at an enemy's muzzle while it charges a volley.
 * Glow texture is GLOW px wide, so scale 1 = 128px diameter.
 */
export const ENEMY_CHARGE_FX = {
  COLOR: ENEMY_BULLET_FX_COLOR,
  SCALE_START: 0.06,
  SCALE_END: 0.36,
  ALPHA_START: 0.35,
  ALPHA_END: 1,
  /**
   * A ring is fired from the whole hull, so its charge glow sits on the
   * centre of the enemy and grows to this many times the enemy's radius.
   */
  CENTER_END_DIAMETER_RATIO: 3.4,
  /**
   * A fan at least this wide fires from most of the hull, so it gets the
   * centred glow of a ring instead of a glow at the nose.
   */
  CENTERED_MIN_SPREAD_RADIANS: Math.PI
} as const;

/**
 * The strip drawn along a lunge's path while the enemy aims. It brightens
 * until the lunge starts, then shortens as the enemy flies down it.
 */
export const ENEMY_LUNGE_FX = {
  /** Lane width as a multiple of the enemy's diameter. */
  LANE_WIDTH_RATIO: 1.1,
  ALPHA_START: 0.12,
  ALPHA_END: 0.6
} as const;

/** A puff of sparks at an enemy's muzzle when it fires. */
export const ENEMY_FIRE_FX = {
  PARTICLE_COUNT: 5,
  SPEED_MIN: 40,
  SPEED_MAX: 150,
  LIFESPAN_MS: 180,
  SCALE_START: 0.5,
  MAX_ALIVE_PARTICLES: 160
} as const;

export const EXPERIENCE_FX = {
  /** Gem body tint. Matches the cyan LV bar in the HUD so "cyan = XP" everywhere. */
  GEM_COLOR: 0x3df2ff,
  GLOW_COLOR: 0x1fb8ff,
  GEM_SCALE: 0.62,
  GLOW_SCALE: 0.3,
  GLOW_ALPHA: 0.35,
  /** The gem "spins" by squashing its width, a cheap fake 3D rotation. */
  SPIN_SPEED_RADIANS_PER_MS: 0.006,
  SPIN_MIN_WIDTH_RATIO: 0.35,
  COLLECT_PARTICLE_COUNT: 4,
  LEVEL_UP_PARTICLE_COUNT: 56,
  LEVEL_UP_CORE_COLOR: 0xffffff
} as const;

export const RETICLE_FX = {
  COLOR: 0xffffff,
  ACCENT_COLOR: 0xffffff,
  ALPHA: 0.9,
  RADIUS: 11,
  LINE_WIDTH: 2,
  TICK_LENGTH: 6,
  TICK_GAP: 4,
  CENTER_DOT_RADIUS: 1.5
} as const;
