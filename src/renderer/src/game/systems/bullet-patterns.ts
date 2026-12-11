import {
  BULLET_PATTERN_KINDS,
  type BulletPatternDefinition
} from "../config/bullet-pattern-config";
import { type EnemyBulletPool } from "./EnemyBulletPool";

/**
 * Turns one pattern definition into bullets.
 *
 * `aimAngle` is the direction from the shooter to its target, in radians.
 * Patterns are pure geometry on top of that angle, so the same pattern works
 * for any enemy at any position.
 */
export function emitBulletPattern(
  pattern: BulletPatternDefinition,
  bulletPool: EnemyBulletPool,
  originX: number,
  originY: number,
  aimAngle: number
): void {
  switch (pattern.kind) {
    case BULLET_PATTERN_KINDS.AIMED:
      bulletPool.spawn(
        originX,
        originY,
        Math.cos(aimAngle),
        Math.sin(aimAngle),
        pattern.bulletSpeed
      );
      return;
    default:
      assertNever(pattern.kind);
  }
}

function assertNever(value: never): never {
  throw new Error(`Unhandled bullet pattern: ${String(value)}`);
}
