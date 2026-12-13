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
/** The final comet accelerates and the cross pulses during this window. */
export const HEALTH_PICKUP_EXPIRY_WARNING_MS = 3000;

export const HEALTH_PICKUP_VISUAL = {
  COLOR: 0x36ff27,
  GLOW_COLOR: 0x2dff6a,
  COMET_END_MS: HEALTH_PICKUP_LIFETIME_MS / 2,
  COMET_FADE_MS: 400,
  FINAL_ORBIT_SPEED: 2,
  PULSE_PERIOD_MS: 500,
  PULSE_MIN_ALPHA: 0.55,
  COLLECT_PARTICLE_COUNT: 14
} as const;
