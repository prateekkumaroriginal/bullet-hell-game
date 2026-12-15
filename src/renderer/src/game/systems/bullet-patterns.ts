import {
  BULLET_SHAPE_KINDS,
  type BulletShape
} from "../config/bullet-pattern-config";
import { type EnemyBulletPool } from "./EnemyBulletPool";

const FULL_CIRCLE_RADIANS = Math.PI * 2;
const HALF = 0.5;

/**
 * Fires one shape: every bullet that leaves the enemy in a single instant.
 *
 * `angle` is the firing direction in radians. Each bullet starts
 * `startDistance` away from the centre along its own direction, so shots
 * leave from the rim of the ship instead of from inside it.
 *
 * Shapes are pure geometry on top of `angle`, so the same shape works for
 * any enemy at any position. Timing (bursts, spirals) is handled by the
 * caller, which simply calls this again with a new angle.
 */
export function emitBulletShape(
  shape: BulletShape,
  bulletPool: EnemyBulletPool,
  centerX: number,
  centerY: number,
  startDistance: number,
  angle: number,
  bulletSpeed: number,
  damage?: number
): void {
  switch (shape.kind) {
    case BULLET_SHAPE_KINDS.SINGLE:
      spawnAlongAngle(bulletPool, centerX, centerY, startDistance, angle, bulletSpeed, damage);
      return;
    case BULLET_SHAPE_KINDS.FAN: {
      if (shape.bulletCount <= 1) {
        spawnAlongAngle(bulletPool, centerX, centerY, startDistance, angle, bulletSpeed, damage);
        return;
      }

      // Bullet 0 sits on one edge of the spread and the last on the other.
      const stepRadians = shape.spreadRadians / (shape.bulletCount - 1);
      const firstAngle = angle - shape.spreadRadians * HALF;

      for (let bulletIndex = 0; bulletIndex < shape.bulletCount; bulletIndex += 1) {
        spawnAlongAngle(
          bulletPool,
          centerX,
          centerY,
          startDistance,
          firstAngle + stepRadians * bulletIndex,
          bulletSpeed,
          damage
        );
      }

      return;
    }
    case BULLET_SHAPE_KINDS.RING: {
      const stepRadians = FULL_CIRCLE_RADIANS / shape.bulletCount;

      for (let bulletIndex = 0; bulletIndex < shape.bulletCount; bulletIndex += 1) {
        spawnAlongAngle(
          bulletPool,
          centerX,
          centerY,
          startDistance,
          angle + stepRadians * bulletIndex,
          bulletSpeed,
          damage
        );
      }

      return;
    }
    default:
      assertNever(shape);
  }
}

function spawnAlongAngle(
  bulletPool: EnemyBulletPool,
  centerX: number,
  centerY: number,
  startDistance: number,
  angle: number,
  bulletSpeed: number,
  damage?: number
): void {
  const directionX = Math.cos(angle);
  const directionY = Math.sin(angle);

  bulletPool.spawn(
    centerX + directionX * startDistance,
    centerY + directionY * startDistance,
    directionX,
    directionY,
    bulletSpeed,
    damage
  );
}

function assertNever(value: never): never {
  throw new Error(`Unhandled bullet shape: ${JSON.stringify(value)}`);
}
