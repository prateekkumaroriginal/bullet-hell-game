/**
 * Enemy bullets are round orbs, the opposite of the player's long green
 * bolts, so the two can never be confused in a crowded arena.
 */
export const ENEMY_BULLET_POOL_SIZE = 512;
export const ENEMY_BULLET_DAMAGE = 10;
/** Collision radius. Smaller than the drawn orb, which includes a soft glow. */
export const ENEMY_BULLET_HIT_RADIUS = 6;
export const ENEMY_BULLET_DESPAWN_PADDING = 24;

export const ENEMY_BULLET_VISUAL = {
  TEXTURE_KEY: "enemy-bullet-orb",
  TEXTURE_SIZE: 48,
  DISPLAY_SIZE: 26,
  /** A new bullet swells from this scale to full size, so its origin reads. */
  SPAWN_SCALE_RATIO: 0.35,
  SPAWN_GROW_MS: 90,
  CORE_COLOR: "#ffffff",
  BODY_COLOR: "#ff4fb0",
  /** Gradient stops, as a fraction of the texture radius. */
  CORE_STOP: 0.2,
  BODY_STOP: 0.4,
  EDGE_STOP: 0.52,
  EDGE_ALPHA: 0.55,
  GLOW_ALPHA: 0.2,
  GLOW_STOP: 0.7
} as const;

/** Tint for effects that belong to enemy fire (muzzle sparks). */
export const ENEMY_BULLET_FX_COLOR = 0xff4fb0;
