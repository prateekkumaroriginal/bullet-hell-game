import Phaser from "phaser";
import { approachAltitude, segmentHitsSphere, type Position3 } from "./flight";
import { FLIGHT } from "../config/flight-config";
import {
  COLLISION_CATEGORIES,
  canCollide,
  type CollisionCategory
} from "../config/collision-config";
import {
  ENEMY_BULLET_DAMAGE,
  ENEMY_BULLET_DESPAWN_PADDING,
  ENEMY_BULLET_HIT_RADIUS,
  ENEMY_BULLET_POOL_SIZE,
  ENEMY_BULLET_VISUAL
} from "../config/enemy-bullet-config";
import { FX_DEPTHS } from "../config/fx-config";
import { MILLISECONDS_PER_SECOND } from "../config/time-config";
import { ensureEnemyBulletTexture } from "../fx/fx-textures";
import { ArenaBounds } from "./ArenaBounds";

export type EnemyBullet = {
  view: Phaser.GameObjects.Image;
  poolIndex: number;
  previous: Position3;
  x: number;
  y: number;
  z: number;
  targetZ: number;
  velocityX: number;
  velocityY: number;
  ageMs: number;
  radius: number;
  damage: number;
  collisionCategory: CollisionCategory;
};

const FULL_SCALE = ENEMY_BULLET_VISUAL.DISPLAY_SCALE;

/**
 * Every enemy bullet in the arena lives here.
 *
 * Phaser concept: creating and destroying game objects during a fight makes
 * the garbage collector run, which shows up as stutter. So all bullets are
 * created once, hidden, and reused. A bullet hell can have hundreds of shots
 * on screen, which is why this pool is much larger than the player's.
 *
 * Each bullet is a single Image using one shared texture, so Phaser can draw
 * the whole pool in one batch (one draw call) however many are active.
 */
export class EnemyBulletPool {
  private readonly bullets: EnemyBullet[];
  private readonly activeBullets: EnemyBullet[] = [];
  private readonly freeBulletIndexes: number[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly arenaBounds: ArenaBounds,
    private readonly getPlayer: () => Position3
  ) {
    ensureEnemyBulletTexture(scene);
    this.bullets = Array.from({ length: ENEMY_BULLET_POOL_SIZE }, (_, index) =>
      this.createBullet(index)
    );

    for (const bullet of this.bullets) {
      this.freeBulletIndexes.push(bullet.poolIndex);
    }
  }

  get active(): readonly EnemyBullet[] {
    return this.activeBullets;
  }

  /**
   * `directionX/Y` must already be a unit vector. Takes plain numbers so that
   * firing a 40-bullet ring allocates nothing. When the pool is empty the shot
   * is skipped: a missing bullet is better than a frame-time spike.
   */
  spawn(
    x: number,
    y: number,
    directionX: number,
    directionY: number,
    speed: number,
    z: number
  ): void {
    const bulletIndex = this.freeBulletIndexes.pop();

    if (bulletIndex === undefined) {
      return;
    }

    const bullet = this.bullets[bulletIndex];

    // Reused bullets must start with a clean visual state, even before update.
    bullet.view.clearTint().setAlpha(1);
    bullet.previous.x = x;
    bullet.previous.y = y;
    bullet.previous.z = z;
    bullet.z = z;
    bullet.targetZ = this.getPlayer().z;
    bullet.x = x;
    bullet.y = y;
    bullet.velocityX = directionX * speed;
    bullet.velocityY = directionY * speed;
    bullet.ageMs = 0;
    bullet.view.setPosition(x, y);
    // Bullets fly straight, so facing the path once at spawn is enough.
    bullet.view.setRotation(Math.atan2(directionY, directionX));
    bullet.view.setScale(FULL_SCALE * ENEMY_BULLET_VISUAL.SPAWN_SCALE_RATIO);
    bullet.view.setActive(true);
    bullet.view.setVisible(true);
    this.activeBullets.push(bullet);
  }

  update(delta: number): void {
    const deltaSeconds = delta / MILLISECONDS_PER_SECOND;
    const player = this.getPlayer();

    for (let index = this.activeBullets.length - 1; index >= 0; index -= 1) {
      const bullet = this.activeBullets[index];

      bullet.previous.x = bullet.x;
      bullet.previous.y = bullet.y;
      bullet.previous.z = bullet.z;
      bullet.z = approachAltitude(
        bullet.z, bullet.targetZ, FLIGHT.enemyShotClimbSpeed * deltaSeconds
      );
      const distant = Math.abs(bullet.z - player.z) > FLIGHT.warningDistance;
      if (distant !== bullet.view.isTinted) {
        if (distant) {
          bullet.view.setTint(FLIGHT.distantTint).setAlpha(FLIGHT.distantAlpha);
        } else {
          bullet.view.clearTint().setAlpha(1);
        }
      }
      bullet.x += bullet.velocityX * deltaSeconds;
      bullet.y += bullet.velocityY * deltaSeconds;

      if (
        !this.arenaBounds.containsWithPadding(
          bullet.x,
          bullet.y,
          ENEMY_BULLET_DESPAWN_PADDING
        )
      ) {
        this.deactivateActiveBullet(index);
        continue;
      }

      bullet.view.setPosition(bullet.x, bullet.y);

      // Only young bullets are still growing; the rest skip the scale call.
      if (bullet.ageMs < ENEMY_BULLET_VISUAL.SPAWN_GROW_MS) {
        bullet.ageMs += delta;
        bullet.view.setScale(
          FULL_SCALE *
            Phaser.Math.Linear(
              ENEMY_BULLET_VISUAL.SPAWN_SCALE_RATIO,
              1,
              Math.min(1, bullet.ageMs / ENEMY_BULLET_VISUAL.SPAWN_GROW_MS)
            )
        );
      }
    }
  }

  /**
   * Returns the damage of the first bullet touching the sphere, removing that
   * bullet, or 0 when nothing touches it. One hit per call is enough: the
   * player becomes invulnerable for a moment after any hit.
   */
  resolveSphereHit(
    target: Position3,
    radius: number,
    targetCategory: CollisionCategory
  ): number {
    for (let index = this.activeBullets.length - 1; index >= 0; index -= 1) {
      const bullet = this.activeBullets[index];

      if (!canCollide(bullet.collisionCategory, targetCategory)) {
        continue;
      }

      const hitDistance = bullet.radius + radius;

      if (!segmentHitsSphere(bullet.previous, bullet, target, hitDistance)) {
        continue;
      }

      const damage = bullet.damage;

      this.deactivateActiveBullet(index);
      return damage;
    }

    return 0;
  }

  /** Remove every bullet at once, e.g. when the stage is cleared. */
  clear(): void {
    for (let index = this.activeBullets.length - 1; index >= 0; index -= 1) {
      this.deactivateActiveBullet(index);
    }
  }

  destroy(): void {
    for (const bullet of this.bullets) {
      bullet.view.destroy();
    }

    this.activeBullets.length = 0;
    this.freeBulletIndexes.length = 0;
  }

  private createBullet(poolIndex: number): EnemyBullet {
    const view = this.scene.add.image(0, 0, ENEMY_BULLET_VISUAL.TEXTURE_KEY);

    // The origin is the point that sits at x/y and that rotation turns around.
    // Placing it on the shell, not mid-texture, keeps the hitbox on the shell.
    view.setOrigin(
      ENEMY_BULLET_VISUAL.CENTER_X / ENEMY_BULLET_VISUAL.TEXTURE_WIDTH,
      ENEMY_BULLET_VISUAL.CENTER_Y / ENEMY_BULLET_VISUAL.TEXTURE_HEIGHT
    );
    view.setScale(FULL_SCALE);
    view.setDepth(FX_DEPTHS.ENEMY_BULLETS);
    view.setActive(false);
    view.setVisible(false);

    return {
      view,
      poolIndex,
      previous: { x: 0, y: 0, z: 0 },
      x: 0,
      y: 0,
      z: 0,
      targetZ: 0,
      velocityX: 0,
      velocityY: 0,
      ageMs: 0,
      radius: ENEMY_BULLET_HIT_RADIUS,
      damage: ENEMY_BULLET_DAMAGE,
      collisionCategory: COLLISION_CATEGORIES.ENEMY_BULLET
    };
  }

  private deactivateActiveBullet(activeBulletIndex: number): void {
    const bullet = this.activeBullets[activeBulletIndex];
    const lastActiveBullet = this.activeBullets.pop();

    // Swap-remove: move the last bullet into the gap instead of shifting the
    // whole array. Order does not matter, and this keeps removal O(1).
    if (lastActiveBullet && lastActiveBullet !== bullet) {
      this.activeBullets[activeBulletIndex] = lastActiveBullet;
    }

    bullet.view.setActive(false);
    bullet.view.setVisible(false);
    this.freeBulletIndexes.push(bullet.poolIndex);
  }
}
