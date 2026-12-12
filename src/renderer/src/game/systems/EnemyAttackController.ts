import { type CombatFeedback } from "../fx/combat-feedback";
import { emitBulletPattern } from "./bullet-patterns";
import { type EnemyBulletPool } from "./EnemyBulletPool";
import { type Enemy } from "./EnemyPool";
import { type PlayerGameObject } from "./PlayerController";

/**
 * Decides when each shooting enemy fires. Movement stays in `EnemyPool`; this
 * class only reads enemy positions and counts down their attack timers.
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

      // An attack is two timers in a row: the cooldown, then the wind-up.
      // `EnemyPool` draws the charge glow from `attackWindupRemainingMs`.
      if (enemy.attackWindupRemainingMs > 0) {
        enemy.attackWindupRemainingMs = Math.max(
          0,
          enemy.attackWindupRemainingMs - delta
        );

        if (enemy.attackWindupRemainingMs === 0) {
          this.fireVolley(enemy, player);
        }

        continue;
      }

      enemy.attackCooldownRemainingMs -= delta;

      if (enemy.attackCooldownRemainingMs > 0) {
        continue;
      }

      // Adding the cooldown (not assigning it) keeps the long-run fire rate
      // exact even when a frame overshoots the timer by a few milliseconds.
      enemy.attackCooldownRemainingMs += attack.cooldownMs;

      if (attack.windupMs > 0) {
        enemy.attackWindupRemainingMs = attack.windupMs;
      } else {
        this.fireVolley(enemy, player);
      }
    }
  }

  private fireVolley(enemy: Enemy, player: PlayerGameObject): void {
    const attack = enemy.attack;

    if (!attack) {
      return;
    }

    const pattern = attack.patterns[enemy.attackVolleyIndex % attack.patterns.length];
    const aimAngle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
    // Bullets leave from the nose of the ship, not its centre.
    const muzzleX = enemy.x + Math.cos(aimAngle) * enemy.radius;
    const muzzleY = enemy.y + Math.sin(aimAngle) * enemy.radius;

    enemy.attackVolleyIndex += 1;
    emitBulletPattern(pattern, this.bulletPool, muzzleX, muzzleY, aimAngle);
    this.feedback.enemyFired(muzzleX, muzzleY, enemy.typeId);
  }
}
