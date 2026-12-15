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
      const attack = enemy.attack;

      if (!attack || enemy.isSpawning) {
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
        enemy.attack?.bulletDamage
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

  private getAimAngle(enemy: Enemy, player: PlayerGameObject): number {
    return Math.atan2(player.y - enemy.y, player.x - enemy.x);
  }
}
