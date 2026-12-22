import Phaser from "phaser";
import {
  BULLET_SHAPE_KINDS,
  type BulletPatternDefinition
} from "../config/bullet-pattern-config";
import {
  BOSS_PHASE_CHANGE_PAUSE_MS,
  BOSS_SPAWN_TELEGRAPH_MS,
  BOSS_SPAWN_TOP_MARGIN,
  ENEMY_DEFINITIONS,
  ENEMY_HOLD_ARRIVAL_DISTANCE,
  ENEMY_LUNGE_PHASES,
  ENEMY_MOVEMENT_KINDS,
  ENEMY_OVERLAP_FALLBACK_DISTANCE,
  ENEMY_POOL_SIZE,
  ENEMY_SEPARATION_FULL_PUSH_SHARE,
  ENEMY_SEPARATION_RADIUS_MULTIPLIER,
  ENEMY_SEPARATION_STRENGTH,
  ENEMY_SPAWN_TELEGRAPH_MAX_ALPHA,
  ENEMY_SPAWN_TELEGRAPH_MS,
  ENEMY_SPRITE_DEFINITIONS,
  ENEMY_TYPE_IDS,
  ENEMY_WANDER_ARRIVAL_DISTANCE,
  ENEMY_WANDER_MARGIN,
  type BossPhaseDefinition,
  type EnemyAttackDefinition,
  type EnemyDefinition,
  type EnemyLungePhase,
  type EnemyMovementDefinition,
  type EnemySpriteDefinition,
  type EnemyTypeId
} from "../config/enemy-config";
import { MILLISECONDS_PER_SECOND } from "../config/time-config";
import { COLLISION_CATEGORIES, type CollisionCategory } from "../config/collision-config";
import {
  ENEMY_CHARGE_FX,
  ENEMY_HIT_FLASH_COLOR,
  ENEMY_HIT_FLASH_MS,
  ENEMY_FX_PALETTES,
  ENEMY_HEAT_FX,
  FX_DEPTHS,
  FX_TEXTURE_KEYS,
  FX_TEXTURE_SIZES,
  LUNGE_BRACE_FX
} from "../config/fx-config";
import { type CombatFeedback } from "../fx/combat-feedback";
import { EnemyHeat } from "../fx/EnemyHeat";
import { ensureFxTextures } from "../fx/fx-textures";
import { LungeTelegraph } from "../fx/LungeTelegraph";
import { ArenaBounds } from "./ArenaBounds";
import { type PlayerGameObject } from "./PlayerController";

type EnemySpawnEdge = "top" | "right" | "bottom" | "left";

type LungeMovementDefinition = Extract<
  EnemyMovementDefinition,
  { kind: typeof ENEMY_MOVEMENT_KINDS.LUNGE }
>;

type RangeKeepingMovement = {
  preferredRange: number;
  rangeTolerance: number;
  strafeSpeedRatio: number;
};

const ENEMY_SPAWN_EDGES: EnemySpawnEdge[] = ["top", "right", "bottom", "left"];

export type Enemy = {
  spriteView: Phaser.GameObjects.Sprite;
  /** Muzzle glow shown while the enemy charges a volley. */
  chargeView: Phaser.GameObjects.Image;
  /** Arrival warning, and the flash before a lunge. */
  heat: EnemyHeat;
  /** Time since the enemy became solid, counted only while it cools down. */
  arrivalAgeMs: number;
  spriteDefinition: EnemySpriteDefinition;
  isActive: boolean;
  /**
   * True while the enemy is still being announced. Every system that lets
   * enemies act or be hit must skip an enemy in this state.
   */
  isSpawning: boolean;
  spawnRemainingMs: number;
  /** Full length of this enemy's announcement; bosses get a longer one. */
  spawnDurationMs: number;
  /** A boss's phases, or null for an ordinary enemy. */
  bossPhases: readonly BossPhaseDefinition[] | null;
  bossPhaseIndex: number;
  /** Pixels per second this enemy drags the player toward it; 0 for none. */
  pullSpeed: number;
  poolIndex: number;
  spawnId: number;
  typeId: EnemyTypeId;
  contactDamage?: number;
  x: number;
  y: number;
  radius: number;
  health: number;
  maxHealth: number;
  moveSpeed: number;
  experienceOrbCount: number;
  experienceValuePerOrb: number;
  healthDropChance: number;
  collisionCategory: CollisionCategory;
  hitFlashRemainingMs: number;
  movement: EnemyMovementDefinition;
  /** Which way a ranged enemy circles the player: 1 or -1. */
  strafeDirection: number;
  /** Sprite turn rate for hulls that spin instead of facing the player. */
  spinRadiansPerMs: number;
  spinAngle: number;
  lungePhase: EnemyLungePhase;
  /** Counts down the cruise between lunges, then the aim before one. */
  lungeTimerMs: number;
  /** The lunge's path, locked when aiming starts. */
  lungeDirectionX: number;
  lungeDirectionY: number;
  lungeDistanceRemaining: number;
  /** Time until the next pair of trail bullets. `EnemyAttackController` runs it. */
  lungeTrailTimerMs: number;
  /** Time since the lunge left. */
  lungeAgeMs: number;
  /** The path warning. Made the first time this pool slot lunges. */
  lungeTelegraph: LungeTelegraph | null;
  /** Where a wandering enemy is currently heading. */
  wanderTargetX: number;
  wanderTargetY: number;
  /** Null for enemies that only deal contact damage. */
  attack: EnemyAttackDefinition | null;
  attackCooldownRemainingMs: number;
  /** Above 0 while charging; the volley fires when it reaches 0. */
  attackWindupRemainingMs: number;
  /** Counts volleys fired, to step through the attack's pattern list. */
  attackVolleyIndex: number;
  /** Time until a lingering hazard, such as an orbit drone, can hurt it again. */
  contactHitCooldownRemainingMs: number;
  /** The volley being fired right now, shot by shot. Null between volleys. */
  volleyPattern: BulletPatternDefinition | null;
  volleyShotsRemaining: number;
  volleyShotTimerMs: number;
  /** Firing angle of the next shot; a spiral turns it after every shot. */
  volleyAngle: number;
};

export type EnemySpawnToken = {
  poolIndex: number;
  spawnId: number;
  typeId: EnemyTypeId;
};

export type EnemyDeathDrop = {
  x: number;
  y: number;
  experienceOrbCount: number;
  experienceValuePerOrb: number;
  healthDropChance: number;
  /** True when the enemy that died was a boss, which ends its wave. */
  wasBoss: boolean;
};

export class EnemyPool {
  private readonly enemies: Enemy[];
  private readonly activeEnemies: Enemy[] = [];
  private readonly freeEnemyIndexes: number[] = [];
  private readonly spawnPosition = new Phaser.Math.Vector2();
  private readonly separatedPosition = { x: 0, y: 0 };
  private nextSpawnId = 1;
  private activeBossEnemy: Enemy | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly arenaBounds: ArenaBounds,
    private readonly getPlayer: () => PlayerGameObject,
    private readonly feedback: CombatFeedback,
    /** Called once each time a boss moves on to its next phase. */
    private readonly onBossPhaseChanged: (boss: Enemy) => void
  ) {
    ensureFxTextures(scene);
    this.enemies = Array.from({ length: ENEMY_POOL_SIZE }, (_, index) =>
      this.createEnemy(index),
    );

    for (const enemy of this.enemies) {
      this.freeEnemyIndexes.push(enemy.poolIndex);
    }
  }

  get active(): readonly Enemy[] {
    return this.activeEnemies;
  }

  /** The boss currently in the arena, if any. */
  get activeBoss(): Enemy | null {
    return this.activeBossEnemy;
  }

  spawn(source: EnemyTypeId | EnemyDefinition): EnemySpawnToken | null {
    const enemyIndex = this.freeEnemyIndexes.pop();

    if (enemyIndex === undefined) {
      return null;
    }

    const enemy = this.enemies[enemyIndex];
    const enemyDefinition: EnemyDefinition = typeof source === "string" ? ENEMY_DEFINITIONS[source] : source;
    const isBoss = enemyDefinition.boss !== undefined;
    // A boss always arrives at the top centre, so the fight opens the same
    // way every time; everything else comes in from a random edge.
    const spawnPosition = isBoss
      ? this.spawnPosition.set(
          this.arenaBounds.width / 2,
          BOSS_SPAWN_TOP_MARGIN + enemyDefinition.radius
        )
      : this.getRandomEdgeSpawnPosition(enemyDefinition.radius);

    this.applyEnemyDefinition(enemy, enemyDefinition);
    enemy.spawnId = this.nextSpawnId;
    this.nextSpawnId += 1;
    enemy.x = spawnPosition.x;
    enemy.y = spawnPosition.y;
    enemy.isActive = true;
    enemy.isSpawning = true;
    enemy.spawnDurationMs = isBoss
      ? BOSS_SPAWN_TELEGRAPH_MS
      : ENEMY_SPAWN_TELEGRAPH_MS;
    enemy.spawnRemainingMs = enemy.spawnDurationMs;

    if (isBoss) {
      this.activeBossEnemy = enemy;
    }

    this.pickWanderTarget(enemy);
    enemy.spriteView.setAlpha(0);
    this.setEnemySpritePosition(enemy);
    this.setEnemySpriteActive(enemy, true);
    this.activeEnemies.push(enemy);
    return {
      poolIndex: enemy.poolIndex,
      spawnId: enemy.spawnId,
      typeId: enemy.typeId
    };
  }

  isSpawnActive(spawnToken: EnemySpawnToken): boolean {
    const enemy = this.enemies[spawnToken.poolIndex];

    return enemy.isActive && enemy.spawnId === spawnToken.spawnId;
  }

  update(delta: number): void {
    const player = this.getPlayer();
    const deltaSeconds = delta / MILLISECONDS_PER_SECOND;

    for (const enemy of this.activeEnemies) {
      enemy.contactHitCooldownRemainingMs = Math.max(
        0,
        enemy.contactHitCooldownRemainingMs - delta
      );

      if (enemy.isSpawning) {
        this.updateSpawnTelegraph(enemy, delta);
        continue;
      }

      this.moveEnemy(enemy, player, delta, deltaSeconds);
    }

    this.separateEnemies();
    this.syncActiveEnemyViews(player, delta);
  }

  damageActive(
    activeEnemyIndex: number,
    damageAmount: number,
  ): EnemyDeathDrop | undefined {
    const enemy = this.activeEnemies[activeEnemyIndex];

    if (!enemy) {
      return undefined;
    }

    enemy.health -= damageAmount;

    if (enemy.health <= 0) {
      return this.killActive(activeEnemyIndex);
    }

    this.feedback.enemyHit(enemy.x, enemy.y, enemy.typeId);
    this.setEnemyHitFlash(enemy, ENEMY_HIT_FLASH_MS);
    this.updateBossPhase(enemy);
    return undefined;
  }

  /** Destroys every enemy still in the arena, e.g. when their boss falls. */
  killAllActive(deathDrops: EnemyDeathDrop[]): void {
    for (
      let enemyIndex = this.activeEnemies.length - 1;
      enemyIndex >= 0;
      enemyIndex -= 1
    ) {
      // An enemy still being announced never joined the fight: it simply
      // goes, with no explosion and no reward.
      if (this.activeEnemies[enemyIndex].isSpawning) {
        this.deactivateActiveEnemy(enemyIndex);
        continue;
      }

      deathDrops.push(this.killActive(enemyIndex));
    }
  }

  private killActive(activeEnemyIndex: number): EnemyDeathDrop {
    const enemy = this.activeEnemies[activeEnemyIndex];
    const wasBoss = enemy.bossPhases !== null;

    this.feedback.enemyKilled(enemy.x, enemy.y, enemy.typeId, enemy.radius);

    if (wasBoss) {
      this.feedback.bossDefeated(enemy.x, enemy.y, enemy.typeId, enemy.radius);
    }

    const deathDrop: EnemyDeathDrop = {
      x: enemy.x,
      y: enemy.y,
      experienceOrbCount: enemy.experienceOrbCount,
      experienceValuePerOrb: enemy.experienceValuePerOrb,
      healthDropChance: enemy.healthDropChance,
      wasBoss
    };

    this.deactivateActiveEnemy(activeEnemyIndex);
    return deathDrop;
  }

  /**
   * Moves a boss on to its next phase once its health has fallen far enough.
   * The `while` handles one huge hit that crosses two thresholds at once.
   */
  private updateBossPhase(enemy: Enemy): void {
    const phases = enemy.bossPhases;

    if (!phases) {
      return;
    }

    const healthRatio = enemy.health / enemy.maxHealth;
    let phaseIndex = enemy.bossPhaseIndex;

    while (
      phaseIndex + 1 < phases.length &&
      healthRatio <= phases[phaseIndex + 1].healthRatio
    ) {
      phaseIndex += 1;
    }

    if (phaseIndex === enemy.bossPhaseIndex) {
      return;
    }

    const phase = phases[phaseIndex];

    enemy.bossPhaseIndex = phaseIndex;
    enemy.moveSpeed = phase.moveSpeed;
    enemy.movement = phase.movement;
    enemy.attack = phase.attack;
    enemy.pullSpeed = phase.pullSpeed ?? 0;
    // Whatever the old phase was doing is dropped, and the new attacks wait
    // a moment: the pause is the player's cue that the fight has changed.
    enemy.attackVolleyIndex = 0;
    enemy.attackWindupRemainingMs = 0;
    enemy.volleyPattern = null;
    enemy.volleyShotsRemaining = 0;
    enemy.attackCooldownRemainingMs = BOSS_PHASE_CHANGE_PAUSE_MS;
    this.resetLunge(enemy);
    this.pickWanderTarget(enemy);
    this.onBossPhaseChanged(enemy);
  }

  destroy(): void {
    for (const enemy of this.enemies) {
      enemy.spriteView.destroy();
      enemy.chargeView.destroy();
      enemy.heat.destroy();
      enemy.lungeTelegraph?.destroy();
    }

    this.activeEnemies.length = 0;
    this.freeEnemyIndexes.length = 0;
  }

  private createEnemy(poolIndex: number): Enemy {
    const enemyDefinition = ENEMY_DEFINITIONS[ENEMY_TYPE_IDS.CHASER];
    const enemySpriteDefinition = ENEMY_SPRITE_DEFINITIONS[ENEMY_TYPE_IDS.CHASER];
    const spriteView = this.scene.add.sprite(
      0,
      0,
      enemySpriteDefinition.textureKey
    );

    spriteView.setDisplaySize(
      enemySpriteDefinition.displaySize,
      enemySpriteDefinition.displaySize
    );
    spriteView.setDepth(FX_DEPTHS.ENEMIES);
    spriteView.setActive(false);
    spriteView.setVisible(false);

    const chargeView = this.scene.add.image(0, 0, FX_TEXTURE_KEYS.GLOW);

    chargeView.setTint(ENEMY_CHARGE_FX.COLOR);
    chargeView.setBlendMode(Phaser.BlendModes.ADD);
    chargeView.setDepth(FX_DEPTHS.ENEMY_CHARGE);
    chargeView.setActive(false);
    chargeView.setVisible(false);

    return {
      spriteView,
      chargeView,
      heat: new EnemyHeat(this.scene),
      arrivalAgeMs: ENEMY_HEAT_FX.COOL_MS,
      spriteDefinition: enemySpriteDefinition,
      isActive: false,
      isSpawning: false,
      spawnRemainingMs: 0,
      spawnDurationMs: ENEMY_SPAWN_TELEGRAPH_MS,
      bossPhases: null,
      bossPhaseIndex: 0,
      pullSpeed: 0,
      poolIndex,
      spawnId: 0,
      typeId: enemyDefinition.id,
      x: 0,
      y: 0,
      radius: enemyDefinition.radius,
      health: enemyDefinition.maxHealth,
      maxHealth: enemyDefinition.maxHealth,
      moveSpeed: enemyDefinition.moveSpeed,
      experienceOrbCount: enemyDefinition.experienceOrbCount,
      experienceValuePerOrb: enemyDefinition.experienceValuePerOrb,
      healthDropChance: enemyDefinition.healthDropChance,
      collisionCategory: COLLISION_CATEGORIES.ENEMY,
      hitFlashRemainingMs: 0,
      movement: enemyDefinition.movement,
      strafeDirection: 1,
      spinRadiansPerMs: 0,
      spinAngle: 0,
      lungePhase: ENEMY_LUNGE_PHASES.CRUISING,
      lungeTimerMs: 0,
      lungeDirectionX: 0,
      lungeDirectionY: 0,
      lungeDistanceRemaining: 0,
      lungeTrailTimerMs: 0,
      lungeAgeMs: 0,
      lungeTelegraph: null,
      wanderTargetX: 0,
      wanderTargetY: 0,
      attack: null,
      attackCooldownRemainingMs: 0,
      attackWindupRemainingMs: 0,
      attackVolleyIndex: 0,
      contactHitCooldownRemainingMs: 0,
      volleyPattern: null,
      volleyShotsRemaining: 0,
      volleyShotTimerMs: 0,
      volleyAngle: 0
    };
  }

  private applyEnemyDefinition(
    enemy: Enemy,
    enemyDefinition: EnemyDefinition,
  ): void {
    enemy.contactDamage = enemyDefinition.contactDamage;
    enemy.typeId = enemyDefinition.id;
    enemy.radius = enemyDefinition.radius;
    enemy.health = enemyDefinition.maxHealth;
    enemy.maxHealth = enemyDefinition.maxHealth;
    enemy.moveSpeed = enemyDefinition.moveSpeed;
    enemy.experienceOrbCount = enemyDefinition.experienceOrbCount;
    enemy.experienceValuePerOrb = enemyDefinition.experienceValuePerOrb;
    enemy.healthDropChance = enemyDefinition.healthDropChance;
    enemy.movement = enemyDefinition.movement;
    enemy.strafeDirection = Phaser.Math.RND.sign();
    enemy.bossPhases = enemyDefinition.boss?.phases ?? null;
    enemy.bossPhaseIndex = 0;
    enemy.pullSpeed = enemyDefinition.boss?.phases[0].pullSpeed ?? 0;
    enemy.spinRadiansPerMs =
      (enemyDefinition.spinRadiansPerSecond ?? 0) / MILLISECONDS_PER_SECOND;
    enemy.spinAngle = 0;
    this.resetLunge(enemy);

    const attack = enemyDefinition.attack ?? null;

    enemy.attack = attack;
    enemy.attackVolleyIndex = 0;
    enemy.attackWindupRemainingMs = 0;
    enemy.contactHitCooldownRemainingMs = 0;
    enemy.volleyPattern = null;
    enemy.volleyShotsRemaining = 0;
    enemy.attackCooldownRemainingMs = attack
      ? attack.firstVolleyDelayMs +
        Phaser.Math.Between(0, attack.firstVolleyJitterMs)
      : 0;

    const enemySpriteDefinition = ENEMY_SPRITE_DEFINITIONS[enemyDefinition.id];

    enemy.spriteDefinition = enemySpriteDefinition;
    enemy.spriteView.setTexture(enemySpriteDefinition.textureKey);
    enemy.spriteView.setDisplaySize(
      enemySpriteDefinition.displaySize,
      enemySpriteDefinition.displaySize
    );
    enemy.spriteView.play(enemySpriteDefinition.animationKey, true);
  }

  /** Fades the enemy in over the telegraph time, then switches it on. */
  private updateSpawnTelegraph(enemy: Enemy, delta: number): void {
    enemy.spawnRemainingMs = Math.max(0, enemy.spawnRemainingMs - delta);

    if (enemy.spawnRemainingMs > 0) {
      enemy.spriteView.setAlpha(
        (1 - enemy.spawnRemainingMs / enemy.spawnDurationMs) *
          ENEMY_SPAWN_TELEGRAPH_MAX_ALPHA
      );
      return;
    }

    enemy.isSpawning = false;
    enemy.arrivalAgeMs = 0;
    enemy.spriteView.setAlpha(1);
  }

  private moveEnemy(
    enemy: Enemy,
    player: PlayerGameObject,
    delta: number,
    deltaSeconds: number
  ): void {
    const step = enemy.moveSpeed * deltaSeconds;
    const movement = enemy.movement;

    // Once a lunge is aimed its path is fixed, so the player is ignored.
    if (
      movement.kind === ENEMY_MOVEMENT_KINDS.LUNGE &&
      enemy.lungePhase !== ENEMY_LUNGE_PHASES.CRUISING
    ) {
      this.updateLunge(enemy, movement, delta, deltaSeconds);
      return;
    }

    if (movement.kind === ENEMY_MOVEMENT_KINDS.WANDER) {
      this.moveWanderer(enemy, step);
      return;
    }

    if (movement.kind === ENEMY_MOVEMENT_KINDS.HOLD) {
      this.moveToward(
        enemy,
        this.arenaBounds.width * movement.xRatio,
        this.arenaBounds.height * movement.yRatio,
        step,
        ENEMY_HOLD_ARRIVAL_DISTANCE
      );
      return;
    }

    const toPlayerX = player.x - enemy.x;
    const toPlayerY = player.y - enemy.y;
    const distance = Math.hypot(toPlayerX, toPlayerY);

    if (distance === 0) {
      return;
    }

    const directionX = toPlayerX / distance;
    const directionY = toPlayerY / distance;

    switch (movement.kind) {
      case ENEMY_MOVEMENT_KINDS.CHASE:
        enemy.x += directionX * step;
        enemy.y += directionY * step;
        return;
      case ENEMY_MOVEMENT_KINDS.KEEP_RANGE:
        this.moveKeepingRange(
          enemy,
          movement,
          directionX,
          directionY,
          distance,
          step
        );
        return;
      case ENEMY_MOVEMENT_KINDS.LUNGE: {
        enemy.lungeTimerMs -= delta;

        // A lunge never cuts a volley short: it waits for the guns to finish.
        const isAttacking =
          enemy.attackWindupRemainingMs > 0 || enemy.volleyShotsRemaining > 0;

        if (enemy.lungeTimerMs <= 0 && !isAttacking) {
          enemy.lungePhase = ENEMY_LUNGE_PHASES.AIMING;
          enemy.lungeTimerMs = movement.lungeWindupMs;
          enemy.lungeDirectionX = directionX;
          enemy.lungeDirectionY = directionY;
          // A wall ends a lunge, so stop there and never warn about more.
          enemy.lungeDistanceRemaining = Math.min(
            distance + movement.lungeOvershoot,
            this.arenaBounds.distanceToWall(
              enemy.x,
              enemy.y,
              directionX,
              directionY,
              enemy.radius
            )
          );
          return;
        }

        this.moveKeepingRange(
          enemy,
          movement,
          directionX,
          directionY,
          distance,
          step
        );
        return;
      }
      default:
        assertNever(movement);
    }
  }

  private moveKeepingRange(
    enemy: Enemy,
    movement: RangeKeepingMovement,
    directionX: number,
    directionY: number,
    distance: number,
    step: number
  ): void {
    const isTooFar = distance > movement.preferredRange + movement.rangeTolerance;
    const isTooClose = distance < movement.preferredRange - movement.rangeTolerance;

    if (isTooFar) {
      this.moveEnemyClamped(
        enemy,
        enemy.x + directionX * step,
        enemy.y + directionY * step
      );
      return;
    }

    // The perpendicular of (x, y) is (-y, x): moving along it circles the
    // player. While too close the enemy also backs straight away.
    const strafeStep = step * movement.strafeSpeedRatio * enemy.strafeDirection;
    const retreatStep = isTooClose ? step : 0;
    const wasBlocked = this.moveEnemyClamped(
      enemy,
      enemy.x - directionY * strafeStep - directionX * retreatStep,
      enemy.y + directionX * strafeStep - directionY * retreatStep
    );

    // Circling into a wall would pin the enemy there, so turn around.
    if (wasBlocked) {
      enemy.strafeDirection = -enemy.strafeDirection;
    }
  }

  /**
   * Runs the two fixed-path steps of a lunge: hold still while aiming, then
   * fly the locked line until the distance is used up or a wall is hit.
   */
  private updateLunge(
    enemy: Enemy,
    movement: LungeMovementDefinition,
    delta: number,
    deltaSeconds: number
  ): void {
    if (enemy.lungePhase === ENEMY_LUNGE_PHASES.AIMING) {
      enemy.lungeTimerMs -= delta;

      if (enemy.lungeTimerMs <= 0) {
        enemy.lungePhase = ENEMY_LUNGE_PHASES.LUNGING;
        enemy.lungeTrailTimerMs = 0;
        enemy.lungeAgeMs = 0;
        this.feedback.enemyLunged(enemy.x, enemy.y, enemy.typeId, enemy.radius);
      }

      return;
    }

    const travel = Math.min(
      movement.lungeSpeed * deltaSeconds,
      enemy.lungeDistanceRemaining
    );
    const wasBlocked = this.moveEnemyClamped(
      enemy,
      enemy.x + enemy.lungeDirectionX * travel,
      enemy.y + enemy.lungeDirectionY * travel
    );

    enemy.lungeAgeMs += delta;
    enemy.lungeDistanceRemaining -= travel;

    if (wasBlocked || enemy.lungeDistanceRemaining <= 0) {
      enemy.lungePhase = ENEMY_LUNGE_PHASES.CRUISING;
      enemy.lungeTimerMs = movement.lungeCooldownMs;
    }
  }

  /** Puts an enemy back to cruising, with a full wait before its next lunge. */
  private resetLunge(enemy: Enemy): void {
    const movement = enemy.movement;

    enemy.lungePhase = ENEMY_LUNGE_PHASES.CRUISING;
    enemy.lungeTimerMs =
      movement.kind === ENEMY_MOVEMENT_KINDS.LUNGE ? movement.lungeCooldownMs : 0;
    enemy.lungeDistanceRemaining = 0;
    enemy.lungeTrailTimerMs = 0;
  }

  private moveWanderer(enemy: Enemy, step: number): void {
    const hasArrived = this.moveToward(
      enemy,
      enemy.wanderTargetX,
      enemy.wanderTargetY,
      step,
      ENEMY_WANDER_ARRIVAL_DISTANCE
    );

    if (hasArrived) {
      this.pickWanderTarget(enemy);
    }
  }

  /**
   * Steps an enemy toward a point. Returns true once it is within
   * `arrivalDistance`, in which case it does not move this frame.
   */
  private moveToward(
    enemy: Enemy,
    targetX: number,
    targetY: number,
    step: number,
    arrivalDistance: number
  ): boolean {
    const toTargetX = targetX - enemy.x;
    const toTargetY = targetY - enemy.y;
    const distance = Math.hypot(toTargetX, toTargetY);

    if (distance <= arrivalDistance) {
      return true;
    }

    // Never overshoot: a fast enemy would otherwise jitter around its target.
    const travel = Math.min(step, distance);

    enemy.x += (toTargetX / distance) * travel;
    enemy.y += (toTargetY / distance) * travel;

    return false;
  }

  private pickWanderTarget(enemy: Enemy): void {
    // `Math.max` keeps the range valid if the window is smaller than two margins.
    enemy.wanderTargetX = Phaser.Math.Between(
      ENEMY_WANDER_MARGIN,
      Math.max(ENEMY_WANDER_MARGIN, this.arenaBounds.width - ENEMY_WANDER_MARGIN)
    );
    enemy.wanderTargetY = Phaser.Math.Between(
      ENEMY_WANDER_MARGIN,
      Math.max(ENEMY_WANDER_MARGIN, this.arenaBounds.height - ENEMY_WANDER_MARGIN)
    );
  }

  /** Moves an enemy, keeping it inside the arena. True if a wall stopped it. */
  private moveEnemyClamped(enemy: Enemy, x: number, y: number): boolean {
    const clampedPosition = this.arenaBounds.clampCircle(x, y, enemy.radius);
    const wasBlocked = clampedPosition.x !== x || clampedPosition.y !== y;

    enemy.x = clampedPosition.x;
    enemy.y = clampedPosition.y;

    return wasBlocked;
  }

  private deactivateActiveEnemy(activeEnemyIndex: number): void {
    const enemy = this.activeEnemies[activeEnemyIndex];
    const lastActiveEnemy = this.activeEnemies.pop();

    if (lastActiveEnemy && lastActiveEnemy !== enemy) {
      this.activeEnemies[activeEnemyIndex] = lastActiveEnemy;
    }

    enemy.x = 0;
    enemy.y = 0;
    enemy.health = enemy.maxHealth;
    enemy.isActive = false;
    enemy.isSpawning = false;
    enemy.spawnRemainingMs = 0;
    enemy.bossPhases = null;
    enemy.bossPhaseIndex = 0;
    enemy.pullSpeed = 0;

    if (this.activeBossEnemy === enemy) {
      this.activeBossEnemy = null;
    }

    enemy.attackWindupRemainingMs = 0;
    enemy.volleyPattern = null;
    enemy.volleyShotsRemaining = 0;
    enemy.spriteView.setAlpha(1);
    enemy.lungePhase = ENEMY_LUNGE_PHASES.CRUISING;
    enemy.lungeTelegraph?.hide();
    enemy.heat.hide();
    enemy.arrivalAgeMs = ENEMY_HEAT_FX.COOL_MS;
    this.setChargeViewVisible(enemy, false);
    this.setEnemyHitFlash(enemy, 0);
    this.setEnemySpritePosition(enemy);
    this.setEnemySpriteActive(enemy, false);
    this.freeEnemyIndexes.push(enemy.poolIndex);
  }

  private separateEnemies(): void {
    for (
      let firstEnemyIndex = 0;
      firstEnemyIndex < this.activeEnemies.length;
      firstEnemyIndex += 1
    ) {
      const firstEnemy = this.activeEnemies[firstEnemyIndex];

      // An announced enemy must appear exactly where its warning is.
      if (firstEnemy.isSpawning) {
        continue;
      }

      for (
        let secondEnemyIndex = firstEnemyIndex + 1;
        secondEnemyIndex < this.activeEnemies.length;
        secondEnemyIndex += 1
      ) {
        const secondEnemy = this.activeEnemies[secondEnemyIndex];

        if (secondEnemy.isSpawning) {
          continue;
        }

        let deltaX = secondEnemy.x - firstEnemy.x;
        let deltaY = secondEnemy.y - firstEnemy.y;
        const distanceSquared = deltaX * deltaX + deltaY * deltaY;
        const minimumDistance =
          (firstEnemy.radius + secondEnemy.radius) *
          ENEMY_SEPARATION_RADIUS_MULTIPLIER;
        const minimumDistanceSquared = minimumDistance * minimumDistance;

        if (distanceSquared >= minimumDistanceSquared) {
          continue;
        }

        if (distanceSquared === 0) {
          deltaX = ENEMY_OVERLAP_FALLBACK_DISTANCE;
          deltaY = 0;
        }

        const distance = Math.max(
          Math.sqrt(distanceSquared),
          ENEMY_OVERLAP_FALLBACK_DISTANCE,
        );
        const overlap = minimumDistance - distance;
        const pushDistance = overlap * ENEMY_SEPARATION_STRENGTH;
        const pushX = (deltaX / distance) * pushDistance;
        const pushY = (deltaY / distance) * pushDistance;
        // A boss holds its ground: the smaller ship takes the whole push.
        const isFirstBoss = firstEnemy.bossPhases !== null;
        const isSecondBoss = secondEnemy.bossPhases !== null;
        const firstShare = isFirstBoss
          ? 0
          : isSecondBoss
            ? ENEMY_SEPARATION_FULL_PUSH_SHARE
            : 1;
        const secondShare = isSecondBoss
          ? 0
          : isFirstBoss
            ? ENEMY_SEPARATION_FULL_PUSH_SHARE
            : 1;

        this.setEnemyPosition(
          firstEnemy,
          firstEnemy.x - pushX * firstShare,
          firstEnemy.y - pushY * firstShare
        );
        this.setEnemyPosition(
          secondEnemy,
          secondEnemy.x + pushX * secondShare,
          secondEnemy.y + pushY * secondShare
        );
      }
    }
  }

  private syncActiveEnemyViews(player: PlayerGameObject, delta: number): void {
    for (const enemy of this.activeEnemies) {
      if (enemy.hitFlashRemainingMs > 0) {
        this.setEnemyHitFlash(
          enemy,
          Math.max(0, enemy.hitFlashRemainingMs - delta)
        );
      }

      // An aiming or lunging enemy points down its path, not at the player.
      const facingAngle =
        enemy.lungePhase === ENEMY_LUNGE_PHASES.CRUISING
          ? Phaser.Math.Angle.Between(enemy.x, enemy.y, player.x, player.y)
          : Math.atan2(enemy.lungeDirectionY, enemy.lungeDirectionX);

      this.setEnemySpritePosition(enemy);

      if (enemy.spinRadiansPerMs !== 0) {
        enemy.spinAngle += enemy.spinRadiansPerMs * delta;
        enemy.spriteView.setRotation(enemy.spinAngle);
      } else {
        enemy.spriteView.setRotation(
          facingAngle + enemy.spriteDefinition.forwardRotationOffsetRadians
        );
      }

      this.syncChargeView(enemy, facingAngle);
      this.syncLungeTelegraph(enemy, facingAngle, delta);
      // Last, because it copies the ship's final position, angle and size.
      this.syncHeat(enemy, delta);
    }
  }

  /** Draws a lunge's path. Only enemies that lunge ever get this telegraph. */
  private syncLungeTelegraph(enemy: Enemy, facingAngle: number, delta: number): void {
    const movement = enemy.movement;

    if (
      enemy.lungePhase === ENEMY_LUNGE_PHASES.CRUISING ||
      movement.kind !== ENEMY_MOVEMENT_KINDS.LUNGE
    ) {
      enemy.lungeTelegraph?.fadeOut(delta);
      return;
    }

    const telegraph = (enemy.lungeTelegraph ??= new LungeTelegraph(this.scene));

    if (enemy.lungePhase === ENEMY_LUNGE_PHASES.LUNGING) {
      telegraph.launch(
        enemy.x,
        enemy.y,
        facingAngle,
        enemy.lungeDistanceRemaining,
        enemy.radius,
        enemy.lungeAgeMs
      );
      return;
    }

    const elapsedMs = movement.lungeWindupMs - enemy.lungeTimerMs;
    const progress = this.getLungeAimProgress(enemy);

    telegraph.aim(
      enemy.x,
      enemy.y,
      facingAngle,
      enemy.lungeDistanceRemaining,
      enemy.radius,
      progress,
      elapsedMs
    );

    // Only the picture leans back and shakes. The enemy itself holds still.
    const strain = progress * progress;
    const lean = LUNGE_BRACE_FX.LEAN_BACK * strain;
    const shake = LUNGE_BRACE_FX.SHAKE * strain;

    enemy.spriteView.setPosition(
      enemy.x -
        enemy.lungeDirectionX * lean +
        Math.sin(elapsedMs * LUNGE_BRACE_FX.SHAKE_X_RADIANS_PER_MS) * shake,
      enemy.y -
        enemy.lungeDirectionY * lean +
        Math.cos(elapsedMs * LUNGE_BRACE_FX.SHAKE_Y_RADIANS_PER_MS) * shake
    );
  }

  /** From 0 when aiming starts to 1 when the lunge leaves. 0 at other times. */
  private getLungeAimProgress(enemy: Enemy): number {
    const movement = enemy.movement;

    if (
      movement.kind !== ENEMY_MOVEMENT_KINDS.LUNGE ||
      enemy.lungePhase !== ENEMY_LUNGE_PHASES.AIMING
    ) {
      return 0;
    }

    return 1 - Math.max(0, enemy.lungeTimerMs) / movement.lungeWindupMs;
  }

  private syncHeat(enemy: Enemy, delta: number): void {
    const color = ENEMY_FX_PALETTES[enemy.typeId].primary;

    if (enemy.isSpawning) {
      enemy.heat.warmUp(
        enemy.spriteView,
        color,
        1 - enemy.spawnRemainingMs / enemy.spawnDurationMs
      );
      return;
    }

    if (enemy.arrivalAgeMs < ENEMY_HEAT_FX.COOL_MS) {
      const settle = Math.max(0, 1 - enemy.arrivalAgeMs / ENEMY_HEAT_FX.HOT_COOL_MS);
      const size =
        enemy.spriteDefinition.displaySize *
        (1 + ENEMY_HEAT_FX.ARRIVAL_SWELL * settle * settle);

      enemy.spriteView.setDisplaySize(size, size);
      enemy.heat.coolDown(enemy.spriteView, color, enemy.arrivalAgeMs);
      enemy.arrivalAgeMs += delta;

      // One long frame can skip the end of the swell, so always finish at size.
      if (enemy.arrivalAgeMs >= ENEMY_HEAT_FX.COOL_MS) {
        enemy.spriteView.setDisplaySize(
          enemy.spriteDefinition.displaySize,
          enemy.spriteDefinition.displaySize
        );
      }

      return;
    }

    const flash =
      (this.getLungeAimProgress(enemy) - LUNGE_BRACE_FX.FLASH_START) /
      (1 - LUNGE_BRACE_FX.FLASH_START);

    if (flash > 0) {
      enemy.heat.flash(enemy.spriteView, color, LUNGE_BRACE_FX.FLASH_ALPHA * flash);
      return;
    }

    enemy.heat.hide();
  }

  /**
   * Draws the wind-up cue: a glow at the muzzle that grows and brightens
   * until the volley fires. It is only touched while an enemy is charging.
   */
  private syncChargeView(enemy: Enemy, facingAngle: number): void {
    const attack = enemy.attack;

    if (!attack || enemy.attackWindupRemainingMs <= 0 || attack.windupMs <= 0) {
      this.setChargeViewVisible(enemy, false);
      return;
    }

    const progress = 1 - enemy.attackWindupRemainingMs / attack.windupMs;
    // The glow shows where the bullets will come from: the nose for a shot
    // or a fan, the whole hull for a ring or a fan wide enough to act as one.
    const nextPattern =
      attack.patterns[enemy.attackVolleyIndex % attack.patterns.length];
    const shape = nextPattern.shape;
    const firesAllAround =
      shape.kind === BULLET_SHAPE_KINDS.RING ||
      (shape.kind === BULLET_SHAPE_KINDS.FAN &&
        shape.spreadRadians >= ENEMY_CHARGE_FX.CENTERED_MIN_SPREAD_RADIANS);
    const muzzleDistance = firesAllAround ? 0 : enemy.radius;
    const endScale = firesAllAround
      ? (enemy.radius * ENEMY_CHARGE_FX.CENTER_END_DIAMETER_RATIO) /
        FX_TEXTURE_SIZES.GLOW
      : ENEMY_CHARGE_FX.SCALE_END;

    enemy.chargeView.setPosition(
      enemy.x + Math.cos(facingAngle) * muzzleDistance,
      enemy.y + Math.sin(facingAngle) * muzzleDistance
    );
    enemy.chargeView.setScale(
      Phaser.Math.Linear(ENEMY_CHARGE_FX.SCALE_START, endScale, progress)
    );
    enemy.chargeView.setAlpha(
      Phaser.Math.Linear(
        ENEMY_CHARGE_FX.ALPHA_START,
        ENEMY_CHARGE_FX.ALPHA_END,
        progress
      )
    );
    this.setChargeViewVisible(enemy, true);
  }

  private setChargeViewVisible(enemy: Enemy, isVisible: boolean): void {
    if (enemy.chargeView.visible === isVisible) {
      return;
    }

    enemy.chargeView.setActive(isVisible);
    enemy.chargeView.setVisible(isVisible);
  }

  /**
   * Phaser 4 concept: tint mode FILL replaces every opaque pixel with the tint
   * color, giving the classic white "hit flash". We only touch the sprite when
   * the flash starts or ends, not every frame, to keep the hot loop cheap.
   */
  private setEnemyHitFlash(enemy: Enemy, remainingMs: number): void {
    const wasFlashing = enemy.hitFlashRemainingMs > 0;
    const isFlashing = remainingMs > 0;

    enemy.hitFlashRemainingMs = remainingMs;

    if (wasFlashing === isFlashing) {
      return;
    }

    if (isFlashing) {
      enemy.spriteView
        .setTint(ENEMY_HIT_FLASH_COLOR)
        .setTintMode(Phaser.TintModes.FILL);
      return;
    }

    enemy.spriteView.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
  }

  private setEnemySpritePosition(enemy: Enemy): void {
    enemy.spriteView.setPosition(enemy.x, enemy.y);
  }

  private setEnemySpriteActive(enemy: Enemy, isActive: boolean): void {
    enemy.spriteView.setActive(isActive);
    enemy.spriteView.setVisible(isActive);
  }

  private setEnemyPosition(enemy: Enemy, x: number, y: number): void {
    const clampedPosition = this.arenaBounds.clampCircle(x, y, enemy.radius);

    this.separatedPosition.x = clampedPosition.x;
    this.separatedPosition.y = clampedPosition.y;
    enemy.x = this.separatedPosition.x;
    enemy.y = this.separatedPosition.y;
  }

  private getRandomEdgeSpawnPosition(enemyRadius: number): Phaser.Math.Vector2 {
    const edge = Phaser.Math.RND.pick(ENEMY_SPAWN_EDGES);

    switch (edge) {
      case "top":
        return this.spawnPosition.set(
          this.getRandomSpawnCoordinate(this.arenaBounds.width, enemyRadius),
          enemyRadius,
        );
      case "right":
        return this.spawnPosition.set(
          this.arenaBounds.width - enemyRadius,
          this.getRandomSpawnCoordinate(this.arenaBounds.height, enemyRadius),
        );
      case "bottom":
        return this.spawnPosition.set(
          this.getRandomSpawnCoordinate(this.arenaBounds.width, enemyRadius),
          this.arenaBounds.height - enemyRadius,
        );
      case "left":
        return this.spawnPosition.set(
          enemyRadius,
          this.getRandomSpawnCoordinate(this.arenaBounds.height, enemyRadius),
        );
      default:
        return assertNever(edge);
    }
  }

  private getRandomSpawnCoordinate(arenaSize: number, enemyRadius: number): number {
    const minCoordinate = enemyRadius;
    const maxCoordinate = Math.max(enemyRadius, arenaSize - enemyRadius);

    return Phaser.Math.Between(minCoordinate, maxCoordinate);
  }
}

function assertNever(value: never): never {
  throw new Error(`Unhandled enemy case: ${JSON.stringify(value)}`);
}
