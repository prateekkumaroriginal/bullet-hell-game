import { type EnemyTypeId } from "../config/enemy-config";

/**
 * Gameplay systems report "what just happened" through this narrow interface.
 * They never import the FX controller directly, which keeps simulation code
 * free of rendering concerns and lets tests pass `NO_COMBAT_FEEDBACK`.
 *
 * Methods take plain numbers instead of payload objects so hot paths
 * (bullet hits, firing) never allocate.
 */
export type CombatFeedback = {
  enemySpawned(x: number, y: number, typeId: EnemyTypeId): void;
  enemyHit(x: number, y: number, typeId: EnemyTypeId): void;
  enemyKilled(x: number, y: number, typeId: EnemyTypeId, radius: number): void;
  enemyFired(x: number, y: number, typeId: EnemyTypeId): void;
  playerDamaged(x: number, y: number): void;
  weaponFired(x: number, y: number, directionX: number, directionY: number): void;
  experienceCollected(x: number, y: number): void;
};

const noop = (): void => {};

export const NO_COMBAT_FEEDBACK: CombatFeedback = {
  enemySpawned: noop,
  enemyHit: noop,
  enemyKilled: noop,
  enemyFired: noop,
  playerDamaged: noop,
  weaponFired: noop,
  experienceCollected: noop
};
