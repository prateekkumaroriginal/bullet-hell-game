/**
 * The bullet pattern library.
 *
 * A pattern describes one enemy volley as data, in two parts:
 * - a SHAPE: what leaves the enemy in one instant (one bullet, a fan, a ring)
 * - a REPETITION: how many times that shape is fired in a row, how far apart
 *   in time, and how much it turns between shots
 *
 * Most bullet hell patterns are combinations of those two. A ring fired once
 * is a ring; the same ring fired ten times while turning draws a spiral.
 *
 * The code that turns a pattern into bullets is `systems/bullet-patterns.ts`
 * (shapes) and `systems/EnemyAttackController.ts` (repetition over time).
 */
export const BULLET_SHAPE_KINDS = {
  SINGLE: "single",
  FAN: "fan",
  RING: "ring"
} as const;

export type BulletShape =
  | {
      /** One bullet along the firing angle. */
      kind: typeof BULLET_SHAPE_KINDS.SINGLE;
    }
  | {
      /** Several bullets spread evenly around the firing angle. */
      kind: typeof BULLET_SHAPE_KINDS.FAN;
      bulletCount: number;
      /** Angle between the two outermost bullets. */
      spreadRadians: number;
    }
  | {
      /** Bullets spaced evenly around a full circle. */
      kind: typeof BULLET_SHAPE_KINDS.RING;
      bulletCount: number;
    };

export type BulletPatternDefinition = {
  shape: BulletShape;
  /** Pixels per second. */
  bulletSpeed: number;
  /** Rotation added to the aim angle. 0 fires straight at the target. */
  angleOffsetRadians: number;
  /** How many times the shape is fired in one volley. */
  shotCount: number;
  /** Time between the shots of one volley. */
  shotIntervalMs: number;
  /** Rotation added after every shot. This is what bends a volley into a spiral. */
  turnRadiansPerShot: number;
};

const FULL_CIRCLE_RADIANS = Math.PI * 2;
const HALF = 0.5;

const SINGLE_SHOT = {
  shotCount: 1,
  shotIntervalMs: 0,
  turnRadiansPerShot: 0
} as const;

/** One bullet straight at the target. */
export const aimedShot = (options: {
  bulletSpeed: number;
}): BulletPatternDefinition => ({
  shape: { kind: BULLET_SHAPE_KINDS.SINGLE },
  bulletSpeed: options.bulletSpeed,
  angleOffsetRadians: 0,
  ...SINGLE_SHOT
});

/**
 * A short stream of single bullets along one line. The angle is locked when
 * the volley starts, so stepping sideways clears the whole stream.
 */
export const burst = (options: {
  bulletSpeed: number;
  shotCount: number;
  shotIntervalMs: number;
}): BulletPatternDefinition => ({
  shape: { kind: BULLET_SHAPE_KINDS.SINGLE },
  bulletSpeed: options.bulletSpeed,
  angleOffsetRadians: 0,
  shotCount: options.shotCount,
  shotIntervalMs: options.shotIntervalMs,
  turnRadiansPerShot: 0
});

/** A spread of bullets centred on the target. */
export const fan = (options: {
  bulletCount: number;
  spreadRadians: number;
  bulletSpeed: number;
}): BulletPatternDefinition => ({
  shape: {
    kind: BULLET_SHAPE_KINDS.FAN,
    bulletCount: options.bulletCount,
    spreadRadians: options.spreadRadians
  },
  bulletSpeed: options.bulletSpeed,
  angleOffsetRadians: 0,
  ...SINGLE_SHOT
});

/**
 * A full circle of bullets. With `gapAtTarget` the ring is turned by half a
 * step, so the target sits between two bullets instead of in front of one.
 * Alternating the two forces the player to move for every ring.
 */
export const ring = (options: {
  bulletCount: number;
  bulletSpeed: number;
  gapAtTarget?: boolean;
}): BulletPatternDefinition => ({
  shape: { kind: BULLET_SHAPE_KINDS.RING, bulletCount: options.bulletCount },
  bulletSpeed: options.bulletSpeed,
  angleOffsetRadians: options.gapAtTarget
    ? (FULL_CIRCLE_RADIANS / options.bulletCount) * HALF
    : 0,
  ...SINGLE_SHOT
});

/**
 * Several rings in a row, each turned by half a step from the last, so the
 * gaps of one ring are covered by the bullets of the next. The player has to
 * weave: stand in a gap, then step into the next one.
 */
export const ringVolley = (options: {
  bulletCount: number;
  ringCount: number;
  ringIntervalMs: number;
  bulletSpeed: number;
}): BulletPatternDefinition => ({
  shape: { kind: BULLET_SHAPE_KINDS.RING, bulletCount: options.bulletCount },
  bulletSpeed: options.bulletSpeed,
  angleOffsetRadians: 0,
  shotCount: options.ringCount,
  shotIntervalMs: options.ringIntervalMs,
  turnRadiansPerShot: (FULL_CIRCLE_RADIANS / options.bulletCount) * HALF
});

/**
 * A ring with one wide opening, fired again and again while turning, so the
 * opening sweeps around the enemy. It starts on the target; from then on the
 * player has to travel with it.
 *
 * It is built from a fan: a fan that covers everything except `gapRadians`,
 * pointed directly away from the target, leaves the gap facing the target.
 */
export const gapSweep = (options: {
  bulletCount: number;
  gapRadians: number;
  shotCount: number;
  shotIntervalMs: number;
  turnRadiansPerShot: number;
  bulletSpeed: number;
}): BulletPatternDefinition => ({
  shape: {
    kind: BULLET_SHAPE_KINDS.FAN,
    bulletCount: options.bulletCount,
    spreadRadians: FULL_CIRCLE_RADIANS - options.gapRadians
  },
  bulletSpeed: options.bulletSpeed,
  angleOffsetRadians: FULL_CIRCLE_RADIANS * HALF,
  shotCount: options.shotCount,
  shotIntervalMs: options.shotIntervalMs,
  turnRadiansPerShot: options.turnRadiansPerShot
});

/**
 * Spiral arms: a small ring (`armCount` bullets) fired again and again while
 * turning. A negative `turnRadiansPerShot` spins it the other way.
 */
export const spiral = (options: {
  armCount: number;
  shotCount: number;
  shotIntervalMs: number;
  turnRadiansPerShot: number;
  bulletSpeed: number;
}): BulletPatternDefinition => ({
  shape: { kind: BULLET_SHAPE_KINDS.RING, bulletCount: options.armCount },
  bulletSpeed: options.bulletSpeed,
  angleOffsetRadians: 0,
  shotCount: options.shotCount,
  shotIntervalMs: options.shotIntervalMs,
  turnRadiansPerShot: options.turnRadiansPerShot
});
