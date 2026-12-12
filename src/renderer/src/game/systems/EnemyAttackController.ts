import {
  ENEMY_LUNGE_PHASES,
  ENEMY_MOVEMENT_KINDS
} from "../config/enemy-config";
import { type CombatFeedback } from "../fx/combat-feedback";
import { emitBulletShape } from "./bullet-patterns";
import { type EnemyBulletPool } from "./EnemyBulletPool";
import { type Enemy } from "./EnemyPool";
import { type PlayerGameObject } from "./PlayerController";

/**
 * Decides when each shooting enemy fires. Movement stays in `EnemyPool`; this
 * class only reads enemy positions and counts down their attack timers.
 *
 * One attack runs through three steps:
 * 1. cooldown: waiting for the next volley
 * 2. wind-up: the charge glow, the player's warning
 * 3. volley: the pattern's shape is fired `shotCount` times
 */
export class EnemyAttackController {
  constructor(
    private readonly bulletPool: EnemyBulletPool,
    private readonly getPlayer: () => PlayerGameObject,
    private readonly feedback: CombatFeedback
  ) {}

  update(delta: number, enemies: readonly Enemy[]): void {
    const player = this.getPlayer();

    for (const enemy of enemies) {
      if (enemy.isSpawning) {
        continue;
      }

      if (enemy.lungePhase === ENEMY_LUNGE_PHASES.LUNGING) {
        this.updateLungeTrail(enemy, delta);
      }

      const attack = enemy.attack;

      if (!attack) {
        continue;
      }

      if (enemy.volleyShotsRemaining > 0) {
        this.updateVolley(enemy, delta);
      }

      // `EnemyPool` draws the charge glow from `attackWindupRemainingMs`.
      if (enemy.attackWindupRemainingMs > 0) {
        enemy.attackWindupRemainingMs = Math.max(
          0,
          enemy.attackWindupRemainingMs - delta
        );

        if (enemy.attackWindupRemainingMs === 0) {
          this.startVolley(enemy, player);
        }

        continue;
      }

      // The guns wait while the enemy aims and lunges; `EnemyPool` in turn
      // never starts a lunge mid-volley, so the two attacks cannot overlap.
      if (enemy.lungePhase !== ENEMY_LUNGE_PHASES.CRUISING) {
        continue;
      }

      enemy.attackCooldownRemainingMs -= delta;

      // A long volley (a spiral) must finish before the next one may start.
      if (enemy.attackCooldownRemainingMs > 0 || enemy.volleyShotsRemaining > 0) {
        continue;
      }

      // Adding the cooldown (not assigning it) keeps the long-run fire rate
      // exact even when a frame overshoots the timer by a few milliseconds.
      enemy.attackCooldownRemainingMs += attack.cooldownMs;

      if (attack.windupMs > 0) {
        enemy.attackWindupRemainingMs = attack.windupMs;
      } else {
        this.startVolley(enemy, player);
      }
    }
  }

  private startVolley(enemy: Enemy, player: PlayerGameObject): void {
    const attack = enemy.attack;

    if (!attack) {
      return;
    }

    const pattern = attack.patterns[enemy.attackVolleyIndex % attack.patterns.length];

    enemy.attackVolleyIndex += 1;
    enemy.volleyPattern = pattern;
    enemy.volleyShotsRemaining = pattern.shotCount;
    enemy.volleyShotTimerMs = 0;
    enemy.volleyAngle =
      this.getAimAngle(enemy, player) + pattern.angleOffsetRadians;
    // Timer is 0, so this fires the first shot in the same frame.
    this.updateVolley(enemy, 0);
  }

  private updateVolley(enemy: Enemy, delta: number): void {
    const pattern = enemy.volleyPattern;

    if (!pattern) {
      enemy.volleyShotsRemaining = 0;
      return;
    }

    enemy.volleyShotTimerMs -= delta;

    // A `while` (not `if`) so a slow frame still fires every shot that was due.
    while (enemy.volleyShotTimerMs <= 0 && enemy.volleyShotsRemaining > 0) {
      emitBulletShape(
        pattern.shape,
        this.bulletPool,
        enemy.x,
        enemy.y,
        enemy.radius,
        enemy.volleyAngle,
        pattern.bulletSpeed,
        enemy.z
      );
      this.feedback.enemyFired(
        enemy.x + Math.cos(enemy.volleyAngle) * enemy.radius,
        enemy.y + Math.sin(enemy.volleyAngle) * enemy.radius,
        enemy.typeId
      );
      enemy.volleyAngle += pattern.turnRadiansPerShot;
      enemy.volleyShotsRemaining -= 1;
      enemy.volleyShotTimerMs += pattern.shotIntervalMs;
    }

    if (enemy.volleyShotsRemaining === 0) {
      enemy.volleyPattern = null;
    }
  }

  /**
   * While an enemy lunges it drops slow bullets to its left and right. They
   * drift apart into two walls, so the lunge's path stays dangerous for a
   * moment after the enemy has gone.
   */
  private updateLungeTrail(enemy: Enemy, delta: number): void {
    const movement = enemy.movement;

    if (movement.kind !== ENEMY_MOVEMENT_KINDS.LUNGE) {
      return;
    }

    enemy.lungeTrailTimerMs -= delta;

    // The perpendicular of the lunge direction (x, y) is (-y, x).
    const sideX = -enemy.lungeDirectionY;
    const sideY = enemy.lungeDirectionX;

    while (enemy.lungeTrailTimerMs <= 0) {
      this.bulletPool.spawn(
        enemy.x + sideX * enemy.radius,
        enemy.y + sideY * enemy.radius,
        sideX,
        sideY,
        movement.trailBulletSpeed,
        enemy.z
      );
      this.bulletPool.spawn(
        enemy.x - sideX * enemy.radius,
        enemy.y - sideY * enemy.radius,
        -sideX,
        -sideY,
        movement.trailBulletSpeed,
        enemy.z
      );
      enemy.lungeTrailTimerMs += movement.trailIntervalMs;
    }
  }

  private getAimAngle(enemy: Enemy, player: PlayerGameObject): number {
    return Math.atan2(player.y - enemy.y, player.x - enemy.x);
  }
}
