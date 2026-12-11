/**
 * Repair pickups: enemies sometimes drop one when destroyed, and flying over
 * it restores some hull. The drop chance itself is per enemy, in
 * `enemy-config.ts`.
 */
export const HEALTH_PICKUP_POOL_SIZE = 12;
export const HEALTH_PICKUP_HEAL_AMOUNT = 15;
export const HEALTH_PICKUP_COLLECT_RADIUS = 28;
export const HEALTH_PICKUP_ATTRACT_RADIUS = 80;
export const HEALTH_PICKUP_ATTRACT_SPEED = 380;
/** A pickup left alone disappears, so the arena never fills up with them. */
export const HEALTH_PICKUP_LIFETIME_MS = 12000;
/** For this long before it disappears, the pickup blinks as a warning. */
export const HEALTH_PICKUP_EXPIRY_WARNING_MS = 3000;

export const HEALTH_PICKUP_VISUAL = {
  COLOR: 0x7dff4a,
  GLOW_COLOR: 0x2dff6a,
  DISPLAY_SIZE: 26,
  GLOW_SCALE: 0.42,
  GLOW_ALPHA: 0.4,
  /** The pickup breathes in and out so it reads as alive, not as debris. */
  PULSE_SPEED_RADIANS_PER_MS: 0.006,
  PULSE_SCALE_AMOUNT: 0.12,
  EXPIRY_BLINK_INTERVAL_MS: 160,
  EXPIRY_BLINK_ALPHA: 0.3,
  COLLECT_PARTICLE_COUNT: 14,
  /** Cross arm thickness as a fraction of the texture size. */
  CROSS_ARM_RATIO: 0.3,
  CROSS_LENGTH_RATIO: 0.78,
  CROSS_CORNER_RADIUS: 4
} as const;
