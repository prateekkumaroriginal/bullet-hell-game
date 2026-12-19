import { SKILL_MAX_STACK_COUNT } from "./skill-config";

/**
 * Orbit Drones: small drones that circle the ship and damage what they touch.
 * How many there are comes from the `orbitalCount` skill stat.
 */
export const ORBITAL_ORBIT_RADIUS = 80;
/** How long one drone takes to go once round the ship. */
export const ORBITAL_LAP_DURATION_MS = 3000;
export const ORBITAL_ANGULAR_SPEED_RADIANS_PER_MS =
  (Math.PI * 2) / ORBITAL_LAP_DURATION_MS;
export const ORBITAL_HIT_RADIUS = 12;
export const ORBITAL_DAMAGE = 0.5;
/**
 * One enemy can be hit by drones only this often, however many overlap it.
 * It is the time between two drones passing the same spot at full rank, so at
 * most one hit lands per drone going past, and a drone touching an enemy for
 * several frames counts once.
 */
export const ORBITAL_HIT_COOLDOWN_MS = ORBITAL_LAP_DURATION_MS / SKILL_MAX_STACK_COUNT;

export const ORBITAL_VISUAL = {
  COLOR: 0x9dff3d,
  CORE_COLOR: 0xffffff,
  GLOW_SCALE: 0.34,
  GLOW_ALPHA: 0.75,
  CORE_SCALE: 0.7
} as const;
