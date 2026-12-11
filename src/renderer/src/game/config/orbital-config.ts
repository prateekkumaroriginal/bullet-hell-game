/**
 * Orbit Drones: small drones that circle the ship and damage what they touch.
 * How many there are comes from the `orbitalCount` skill stat.
 */
export const ORBITAL_ORBIT_RADIUS = 78;
export const ORBITAL_ANGULAR_SPEED_RADIANS_PER_MS = 0.0042;
export const ORBITAL_HIT_RADIUS = 12;
export const ORBITAL_DAMAGE = 1;
/** One enemy can be hit by drones only this often, however many overlap it. */
export const ORBITAL_HIT_COOLDOWN_MS = 420;

export const ORBITAL_VISUAL = {
  COLOR: 0x9dff3d,
  CORE_COLOR: 0xffffff,
  GLOW_SCALE: 0.34,
  GLOW_ALPHA: 0.75,
  CORE_SCALE: 0.7
} as const;

/**
 * Arc Rounds: a bullet hit jumps on to nearby enemies as an electric arc.
 * How many jumps comes from the `chainCount` skill stat.
 */
export const CHAIN_ARC_RANGE = 210;
export const CHAIN_ARC_DAMAGE = 1;

export const CHAIN_ARC_FX = {
  POOL_SIZE: 24,
  COLOR: 0x8fe9ff,
  THICKNESS: 22,
  DURATION_MS: 180
} as const;
