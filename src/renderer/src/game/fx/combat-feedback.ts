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
  /** An enemy has been announced at this spot and will appear shortly. */
  enemySpawnWarned(x: number, y: number, typeId: EnemyTypeId, radius: number): void;
  /** The announced enemy is now solid and dangerous. */
  enemySpawned(x: number, y: number, typeId: EnemyTypeId, radius: number): void;
  enemyHit(x: number, y: number, typeId: EnemyTypeId, z: number): void;
  enemyKilled(x: number, y: number, typeId: EnemyTypeId, radius: number, z: number): void;
  enemyFired(x: number, y: number, typeId: EnemyTypeId): void;
  /** An enemy has finished aiming and is launching its lunge. */
  enemyLunged(x: number, y: number, typeId: EnemyTypeId, radius: number): void;
  bossPhaseChanged(x: number, y: number, typeId: EnemyTypeId, radius: number): void;
  /** Sent on a steady beat while a boss drags the player toward it. */
  bossPulled(x: number, y: number, typeId: EnemyTypeId, radius: number): void;
  /** Sent in addition to `enemyKilled` when the enemy was a boss. */
  bossDefeated(x: number, y: number, typeId: EnemyTypeId, radius: number): void;
  playerDamaged(x: number, y: number): void;
  playerDashed(x: number, y: number): void;
  weaponFired(x: number, y: number, directionX: number, directionY: number): void;
  experienceCollected(x: number, y: number): void;
  healthCollected(x: number, y: number): void;
  /** A bullet hit jumped from one enemy to another. */
  chainArced(fromX: number, fromY: number, toX: number, toY: number, fromZ: number, toZ: number): void;
};

const noop = (): void => {};

export const NO_COMBAT_FEEDBACK: CombatFeedback = {
  enemySpawnWarned: noop,
  enemySpawned: noop,
  enemyHit: noop,
  enemyKilled: noop,
  enemyFired: noop,
  enemyLunged: noop,
  bossPhaseChanged: noop,
  bossPulled: noop,
  bossDefeated: noop,
  playerDamaged: noop,
  playerDashed: noop,
  weaponFired: noop,
  experienceCollected: noop,
  healthCollected: noop,
  chainArced: noop
};
