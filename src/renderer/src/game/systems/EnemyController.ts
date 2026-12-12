import Phaser from "phaser";
import { distanceSquared as spatialDistanceSquared } from "./flight";
import { BULLET_HIT_RADIUS } from "../config/bullet-config";
import {
  BOSS_PULL_RING_INTERVAL_MS,
  BOSS_PULL_SAFE_GAP,
  getEnemyDefinition,
  type EnemyTypeId
} from "../config/enemy-config";
import { MILLISECONDS_PER_SECOND } from "../config/time-config";
import { emitGameplayEvent, GAMEPLAY_EVENTS } from "../events/gameplay-events";
import {
  PLAYER_BULLET_HURT_RADIUS,
  PLAYER_ENEMY_CONTACT_DAMAGE,
  PLAYER_RADIUS
} from "../config/player-config";
import { COLLISION_CATEGORIES, canCollide } from "../config/collision-config";
import { CHAIN_ARC_DAMAGE, CHAIN_ARC_RANGE } from "../config/orbital-config";
import { type CombatFeedback } from "../fx/combat-feedback";
import { ArenaBounds } from "./ArenaBounds";
import { type BulletPool } from "./BulletPool";
import { EnemyAttackController } from "./EnemyAttackController";
import { EnemyBulletPool, type EnemyBullet } from "./EnemyBulletPool";
import {
  EnemyPool,
  type EnemyDeathDrop,
  type Enemy,
  type EnemySpawnToken
} from "./EnemyPool";
import { type GameplayController } from "./GameplayController";
import { PlayerController, type PlayerGameObject } from "./PlayerController";

export class EnemyController implements GameplayController {
  private readonly enemyPool: EnemyPool;
  private readonly enemyBulletPool: EnemyBulletPool;
  private readonly attackController: EnemyAttackController;
  private readonly feedback: CombatFeedback;
  /** Scratch lists reused every frame so chaining never allocates. */
  private readonly chainOriginX: number[] = [];
  private readonly chainOriginY: number[] = [];
  private readonly chainOriginZ: number[] = [];
  private readonly chainOriginSpawnIds: number[] = [];
  private readonly chainVisitedSpawnIds: number[] = [];
  private readonly getPlayer: () => PlayerGameObject;
  /** How far the boss drags the player this frame; (0, 0) when it does not. */
  private readonly playerPullStep = { x: 0, y: 0 };
  private pullRingTimerMs = 0;
  private isBossDefeatPending = false;
  /** What the HUD boss bar last showed, so it is only told about changes. */
  private publishedBossSpawnId = 0;
  private publishedBossHealth = 0;
  private publishedBossPhaseIndex = 0;

  constructor(
    scene: Phaser.Scene,
    arenaBounds: ArenaBounds,
    getPlayer: () => PlayerGameObject,
    feedback: CombatFeedback
  ) {
    this.feedback = feedback;
    this.getPlayer = getPlayer;
    this.enemyPool = new EnemyPool(
      scene,
      arenaBounds,
      getPlayer,
      feedback,
      (boss) => {
        // A phase change wipes the screen: the new phase starts clean, and
        // the player is not punished for bullets from a pattern that ended.
        this.enemyBulletPool.clear();
        feedback.bossPhaseChanged(boss.x, boss.y, boss.typeId, boss.radius);
      }
    );
    this.enemyBulletPool = new EnemyBulletPool(scene, arenaBounds, getPlayer);
    this.attackController = new EnemyAttackController(
      this.enemyBulletPool,
      getPlayer,
      feedback
    );
  }

  /**
   * This frame's pull on the player, in pixels. The scene applies it, because
   * moving the player is `PlayerController`'s job, not this class's.
   */
  get playerPull(): Readonly<{ x: number; y: number }> {
    return this.playerPullStep;
  }

  get activeEnemyCount(): number {
    return this.enemyPool.active.length;
  }

  get activeEnemies(): readonly Enemy[] {
    return this.enemyPool.active;
  }

  get activeEnemyBullets(): readonly EnemyBullet[] {
    return this.enemyBulletPool.active;
  }

  spawnEnemy(enemyTypeId: EnemyTypeId): EnemySpawnToken | null {
    return this.enemyPool.spawn(enemyTypeId);
  }

  isEnemySpawnActive(spawnToken: EnemySpawnToken): boolean {
    return this.enemyPool.isSpawnActive(spawnToken);
  }

  update(delta: number): void {
    // Order matters: enemies move, then fire from their new position, then
    // every bullet (including ones fired this frame) advances.
    this.enemyPool.update(delta);
    this.attackController.update(delta, this.enemyPool.active);
    this.enemyBulletPool.update(delta);
    this.updateBossPull(delta);
    this.publishBossState();
  }

  private updateBossPull(delta: number): void {
    const boss = this.enemyPool.activeBoss;

    this.playerPullStep.x = 0;
    this.playerPullStep.y = 0;

    if (!boss || boss.isSpawning || boss.pullSpeed <= 0) {
      this.pullRingTimerMs = 0;
      return;
    }

    this.pullRingTimerMs -= delta;

    if (this.pullRingTimerMs <= 0) {
      // Assigned, not added: the ring is only a cue, and after a long frame
      // it should not play several times in a row to catch up.
      this.pullRingTimerMs = BOSS_PULL_RING_INTERVAL_MS;
      this.feedback.bossPulled(boss.x, boss.y, boss.typeId, boss.radius);
    }

    const player = this.getPlayer();
    const toBossX = boss.x - player.x;
    const toBossY = boss.y - player.y;
    const distance = Math.hypot(toBossX, toBossY);
    const stopDistance = boss.radius + PLAYER_RADIUS + BOSS_PULL_SAFE_GAP;

    if (distance <= stopDistance) {
      return;
    }

    // Never drag the player past the stop distance in one frame.
    const step = Math.min(
      (boss.pullSpeed * delta) / MILLISECONDS_PER_SECOND,
      distance - stopDistance
    );

    this.playerPullStep.x = (toBossX / distance) * step;
    this.playerPullStep.y = (toBossY / distance) * step;
  }

  /**
   * `chainCount` is how many more enemies each bullet hit arcs on to (the Arc
   * Rounds skill); 0 means plain hits.
   */
  resolveBulletHits(bulletPool: BulletPool, chainCount: number): EnemyDeathDrop[] {
    const deathDrops: EnemyDeathDrop[] = [];

    this.chainOriginX.length = 0;
    this.chainOriginY.length = 0;
    this.chainOriginZ.length = 0;
    this.chainOriginSpawnIds.length = 0;

    const bullets = bulletPool.active;
    const enemies = this.enemyPool.active;
    for (let enemyIndex = enemies.length - 1; enemyIndex >= 0; enemyIndex -= 1) {
      const enemy = enemies[enemyIndex];

      if (enemy.isSpawning) {
        continue;
      }

      const hitDistance = enemy.radius + BULLET_HIT_RADIUS;
      const hitDistanceSquared = hitDistance * hitDistance;

      for (let bulletIndex = bullets.length - 1; bulletIndex >= 0; bulletIndex -= 1) {
        const bullet = bullets[bulletIndex];

        if (!canCollide(bullet.collisionCategory, enemy.collisionCategory)) {
          continue;
        }

        const distanceSquared = spatialDistanceSquared(bullet, enemy);

        if (distanceSquared > hitDistanceSquared) {
          continue;
        }

        if (bullet.hitEnemySpawnIds.includes(enemy.spawnId)) {
          continue;
        }

        // A piercing bullet spends one charge and flies on; a bullet with no
        // charges left stops here.
        if (bullet.pierceRemaining > 0) {
          bullet.pierceRemaining -= 1;
          bullet.hitEnemySpawnIds.push(enemy.spawnId);
        } else {
          bulletPool.deactivate(bullet);
        }

        // Arcs are resolved after this loop: they can kill other enemies, and
        // removing enemies mid-loop would skip or repeat entries.
        if (chainCount > 0) {
          this.chainOriginX.push(enemy.x);
          this.chainOriginY.push(enemy.y);
          this.chainOriginZ.push(enemy.z);
          this.chainOriginSpawnIds.push(enemy.spawnId);
        }

        const deathDrop = this.enemyPool.damageActive(enemyIndex, bullet.damage);

        this.collectDeathDrop(deathDrop, deathDrops);

        // Every bullet touching the enemy this frame lands, so a point-blank
        // spread does the same damage at any frame rate. Once the enemy is
        // dead its slot holds a different enemy, so the remaining bullets
        // are left for that enemy's own turn in the outer loop.
        if (deathDrop) {
          break;
        }
      }
    }

    for (
      let originIndex = 0;
      originIndex < this.chainOriginSpawnIds.length;
      originIndex += 1
    ) {
      this.resolveChain(
        this.chainOriginX[originIndex],
        this.chainOriginY[originIndex],
        this.chainOriginZ[originIndex],
        this.chainOriginSpawnIds[originIndex],
        chainCount,
        deathDrops
      );
    }

    return deathDrops;
  }

  /**
   * Damages every solid enemy touching the drone sphere, at most once per
   * `hitCooldownMs` for each enemy. Used by hazards that linger, such as orbit
   * drones, which would otherwise hit on every frame of contact.
   */
  resolveContactHits(
    x: number,
    y: number,
    radius: number,
    damage: number,
    hitCooldownMs: number,
    deathDrops: EnemyDeathDrop[]
  ): void {
    const enemies = this.enemyPool.active;
    const altitude = this.getPlayer().z;

    for (let enemyIndex = enemies.length - 1; enemyIndex >= 0; enemyIndex -= 1) {
      const enemy = enemies[enemyIndex];

      if (enemy.isSpawning || enemy.contactHitCooldownRemainingMs > 0) {
        continue;
      }

      const hitDistance = enemy.radius + radius;

      if (
        Phaser.Math.Distance.Squared(x, y, enemy.x, enemy.y) +
          (enemy.z - altitude) ** 2 >
        hitDistance * hitDistance
      ) {
        continue;
      }

      enemy.contactHitCooldownRemainingMs = hitCooldownMs;
      this.collectDeathDrop(
        this.enemyPool.damageActive(enemyIndex, damage),
        deathDrops
      );
    }
  }

  /**
   * Call once per frame after every damage source has been resolved. When a
   * boss died this frame, the fight is over: its bullets vanish and whatever
   * escorts are left go down with it, adding their drops to `deathDrops`.
   *
   * It is a separate step because the damage loops walk the enemy list, and
   * emptying that list in the middle of a loop would corrupt it.
   */
  resolveBossDefeat(deathDrops: EnemyDeathDrop[]): void {
    if (!this.isBossDefeatPending) {
      return;
    }

    this.isBossDefeatPending = false;
    this.enemyBulletPool.clear();
    this.enemyPool.killAllActive(deathDrops);
  }

  private collectDeathDrop(
    deathDrop: EnemyDeathDrop | undefined,
    deathDrops: EnemyDeathDrop[]
  ): void {
    if (!deathDrop) {
      return;
    }

    deathDrops.push(deathDrop);

    if (deathDrop.wasBoss) {
      this.isBossDefeatPending = true;
    }
  }

  /** Tells the HUD about the boss, but only when something it shows changed. */
  private publishBossState(): void {
    const boss = this.enemyPool.activeBoss;

    if (!boss) {
      if (this.publishedBossSpawnId !== 0) {
        this.publishedBossSpawnId = 0;
        emitGameplayEvent(GAMEPLAY_EVENTS.BOSS_CHANGED, null);
      }

      return;
    }

    if (
      boss.spawnId === this.publishedBossSpawnId &&
      boss.health === this.publishedBossHealth &&
      boss.bossPhaseIndex === this.publishedBossPhaseIndex
    ) {
      return;
    }

    this.publishedBossSpawnId = boss.spawnId;
    this.publishedBossHealth = boss.health;
    this.publishedBossPhaseIndex = boss.bossPhaseIndex;
    emitGameplayEvent(GAMEPLAY_EVENTS.BOSS_CHANGED, {
      enemyTypeId: boss.typeId,
      name: getEnemyDefinition(boss.typeId).name,
      health: Math.max(0, boss.health),
      maxHealth: boss.maxHealth,
      phaseNumber: boss.bossPhaseIndex + 1,
      phaseCount: boss.bossPhases?.length ?? 1
    });
  }

  /**
   * One chain: from the enemy a bullet hit, jump to the nearest enemy in
   * range, then from that one to the next, never visiting an enemy twice.
   */
  private resolveChain(
    originX: number,
    originY: number,
    originZ: number,
    originSpawnId: number,
    chainCount: number,
    deathDrops: EnemyDeathDrop[]
  ): void {
    const enemies = this.enemyPool.active;
    const rangeSquared = CHAIN_ARC_RANGE * CHAIN_ARC_RANGE;
    let fromX = originX;
    let fromY = originY;
    let fromZ = originZ;

    this.chainVisitedSpawnIds.length = 0;
    this.chainVisitedSpawnIds.push(originSpawnId);

    for (let jump = 0; jump < chainCount; jump += 1) {
      let nearestIndex = -1;
      let nearestDistanceSquared = rangeSquared;

      for (let enemyIndex = 0; enemyIndex < enemies.length; enemyIndex += 1) {
        const enemy = enemies[enemyIndex];

        if (
          enemy.isSpawning ||
          this.chainVisitedSpawnIds.includes(enemy.spawnId)
        ) {
          continue;
        }

        const distanceSquared = Phaser.Math.Distance.Squared(
          fromX,
          fromY,
          enemy.x,
          enemy.y
        ) + (fromZ - enemy.z) ** 2;

        if (distanceSquared <= nearestDistanceSquared) {
          nearestDistanceSquared = distanceSquared;
          nearestIndex = enemyIndex;
        }
      }

      if (nearestIndex === -1) {
        return;
      }

      const target = enemies[nearestIndex];
      // Read the position now: a kill resets the pooled enemy's coordinates.
      const targetX = target.x;
      const targetY = target.y;
      const targetZ = target.z;

      this.chainVisitedSpawnIds.push(target.spawnId);
      this.feedback.chainArced(fromX, fromY, targetX, targetY);

      this.collectDeathDrop(
        this.enemyPool.damageActive(nearestIndex, CHAIN_ARC_DAMAGE),
        deathDrops
      );

      fromX = targetX;
      fromY = targetY;
      fromZ = targetZ;
    }
  }

  resolvePlayerContact(playerController: PlayerController): void {
    if (!playerController.canTakeDamage) {
      return;
    }

    const player = playerController.gameObject;
    for (const enemy of this.enemyPool.active) {
      if (
        enemy.isSpawning ||
        !canCollide(enemy.collisionCategory, COLLISION_CATEGORIES.PLAYER)
      ) {
        continue;
      }

      const hitDistance = enemy.radius + PLAYER_RADIUS;
      const hitDistanceSquared = hitDistance * hitDistance;
      const distanceSquared = spatialDistanceSquared(enemy, player);

      if (distanceSquared > hitDistanceSquared) {
        continue;
      }

      playerController.takeDamage(PLAYER_ENEMY_CONTACT_DAMAGE);
      return;
    }
  }

  /**
   * Enemy bullets test against a smaller sphere than enemy bodies do. That
   * is the bullet hell convention: the ship looks big, but only its core can
   * be shot, which is what makes weaving through dense patterns possible.
   */
  resolveEnemyBulletHits(playerController: PlayerController): void {
    if (!playerController.canTakeDamage) {
      return;
    }

    const player = playerController.gameObject;
    const damage = this.enemyBulletPool.resolveSphereHit(
      player,
      PLAYER_BULLET_HURT_RADIUS,
      COLLISION_CATEGORIES.PLAYER
    );

    if (damage > 0) {
      playerController.takeDamage(damage);
    }
  }

  clearEnemyBullets(): void {
    this.enemyBulletPool.clear();
  }

  destroy(): void {
    this.enemyBulletPool.destroy();
    this.enemyPool.destroy();
  }
}
