import Phaser from "phaser";
import { HEALTH_PICKUP_VISUAL } from "../config/health-pickup-config";
import { CHAIN_ARC_FX } from "../config/orbital-config";
import { ENEMY_BULLET_FX_COLOR } from "../config/enemy-bullet-config";
import {
  ENEMY_TYPE_IDS,
  isBossEnemyType,
  type EnemyTypeId
} from "../config/enemy-config";
import {
  BLOOM_FX,
  BOSS_FX,
  CAMERA_SHAKE,
  ENEMY_FIRE_FX,
  ENEMY_FX_PALETTES,
  ENEMY_HIT_SPARK_COUNT,
  EXPERIENCE_FX,
  EXPLOSION_FX,
  FX_DEPTHS,
  FX_REFERENCE_ENEMY_RADIUS,
  FX_TEXTURE_KEYS,
  KILL_FLASH_FX,
  LARGE_ENEMY_RADIUS,
  MUZZLE_FX,
  PLAYER_DEATH_FX,
  PLAYER_FX,
  RING_FX_PRESETS,
  RING_POOL_SIZE,
  SPARK_FX,
  STAGE_CLEAR_FX,
  THRUSTER_FX,
  type RingFxPreset
} from "../config/fx-config";
import {
  GAME_OVER_OUTRO,
  STAGE_COMPLETE_OUTRO
} from "../config/session-outro-config";
import { PhaseEcho } from "./PhaseEcho";
import { ensureFxTextures } from "./fx-textures";
import { type CombatFeedback } from "./combat-feedback";

const WHITE = 0xffffff;

type Ring = {
  image: Phaser.GameObjects.Image;
  isActive: boolean;
  ageMs: number;
  sizeScale: number;
  preset: RingFxPreset;
};

/** One pooled lightning segment between two enemies. */
type Arc = {
  image: Phaser.GameObjects.Image;
  remainingMs: number;
};

type Followable = {
  x: number;
  y: number;
};

/**
 * Owns every short-lived combat effect: particles, shockwave rings and camera
 * shake. It lives as long as the scene, so a death explosion can keep playing
 * after the session that caused it has ended.
 *
 * Phaser concept: a ParticleEmitter pools its own particles. We create a small,
 * fixed set of emitters up front with `emitting: false` and call `explode()`
 * when something happens. `maxAliveParticles` caps the worst case so a huge
 * wave can never balloon memory or frame time.
 */
export class CombatFxController implements CombatFeedback {
  private readonly explosionEmitters: Record<
    EnemyTypeId,
    Phaser.GameObjects.Particles.ParticleEmitter
  >;
  private readonly killFlashEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly impactEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly enemyFireEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly playerDamageEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly muzzleEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly experienceEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly healEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly thrusterEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly debrisEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly deathFlashEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly bloomEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly stageClearEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private desaturationFilter: Phaser.Filters.ColorMatrix | null = null;
  private readonly allEmitters: Phaser.GameObjects.Particles.ParticleEmitter[];
  private readonly rings: Ring[] = [];
  private readonly arcs: Arc[] = [];
  private readonly muzzleAngle = { min: 0, max: 0 };
  readonly phaseEcho: PhaseEcho;
  private thrusterTarget: Followable | null = null;
  private lastThrusterX = 0;
  private lastThrusterY = 0;
  private isFrozen = false;

  constructor(private readonly scene: Phaser.Scene) {
    ensureFxTextures(scene);
    this.phaseEcho = new PhaseEcho(scene);

    // One emitter per enemy type, because each has its own colour ramp.
    this.explosionEmitters = Object.fromEntries(
      Object.values(ENEMY_TYPE_IDS).map((typeId) => [
        typeId,
        this.createExplosionEmitter(typeId)
      ])
    ) as Record<EnemyTypeId, Phaser.GameObjects.Particles.ParticleEmitter>;
    this.killFlashEmitter = this.createBurstEmitter(
      {
        speed: 0,
        lifespan: KILL_FLASH_FX.LIFESPAN_MS,
        scale: { start: KILL_FLASH_FX.SCALE_START, end: KILL_FLASH_FX.SCALE_END },
        alpha: { start: KILL_FLASH_FX.ALPHA_START, end: 0 }
      },
      KILL_FLASH_FX.MAX_ALIVE_PARTICLES,
      FX_TEXTURE_KEYS.GLOW
    );
    this.impactEmitter = this.createBurstEmitter(
      {
        speed: { min: SPARK_FX.SPEED_MIN, max: SPARK_FX.SPEED_MAX },
        lifespan: { min: SPARK_FX.LIFESPAN_MIN_MS, max: SPARK_FX.LIFESPAN_MAX_MS },
        scale: { start: SPARK_FX.SCALE_START, end: SPARK_FX.SCALE_END },
        color: [WHITE, PLAYER_FX.ACCENT_COLOR, PLAYER_FX.COLOR]
      },
      SPARK_FX.MAX_ALIVE_PARTICLES
    );
    this.enemyFireEmitter = this.createBurstEmitter(
      {
        speed: { min: ENEMY_FIRE_FX.SPEED_MIN, max: ENEMY_FIRE_FX.SPEED_MAX },
        lifespan: ENEMY_FIRE_FX.LIFESPAN_MS,
        scale: { start: ENEMY_FIRE_FX.SCALE_START, end: 0 },
        color: [WHITE, ENEMY_BULLET_FX_COLOR]
      },
      ENEMY_FIRE_FX.MAX_ALIVE_PARTICLES
    );
    this.playerDamageEmitter = this.createBurstEmitter(
      {
        speed: { min: EXPLOSION_FX.SPEED_MIN, max: EXPLOSION_FX.SPEED_MAX },
        lifespan: {
          min: EXPLOSION_FX.LIFESPAN_MIN_MS,
          max: EXPLOSION_FX.LIFESPAN_MAX_MS
        },
        scale: { start: EXPLOSION_FX.SCALE_START, end: EXPLOSION_FX.SCALE_END },
        color: [WHITE, PLAYER_FX.DAMAGE_COLOR]
      },
      SPARK_FX.MAX_ALIVE_PARTICLES
    );
    this.muzzleEmitter = this.createBurstEmitter(
      {
        speed: { min: MUZZLE_FX.SPEED_MIN, max: MUZZLE_FX.SPEED_MAX },
        lifespan: MUZZLE_FX.LIFESPAN_MS,
        scale: { start: MUZZLE_FX.SCALE_START, end: 0 },
        color: [WHITE, PLAYER_FX.ACCENT_COLOR, PLAYER_FX.COLOR]
      },
      MUZZLE_FX.MAX_ALIVE_PARTICLES
    );
    this.experienceEmitter = this.createBurstEmitter(
      {
        speed: { min: SPARK_FX.SPEED_MIN, max: SPARK_FX.SPEED_MAX },
        lifespan: {
          min: EXPLOSION_FX.LIFESPAN_MIN_MS,
          max: EXPLOSION_FX.LIFESPAN_MAX_MS
        },
        scale: { start: SPARK_FX.SCALE_START, end: 0 },
        color: [WHITE, EXPERIENCE_FX.GEM_COLOR, EXPERIENCE_FX.GLOW_COLOR]
      },
      SPARK_FX.MAX_ALIVE_PARTICLES
    );
    this.healEmitter = this.createBurstEmitter(
      {
        speed: { min: SPARK_FX.SPEED_MIN, max: SPARK_FX.SPEED_MAX },
        lifespan: {
          min: EXPLOSION_FX.LIFESPAN_MIN_MS,
          max: EXPLOSION_FX.LIFESPAN_MAX_MS
        },
        scale: { start: SPARK_FX.SCALE_START, end: 0 },
        color: [WHITE, HEALTH_PICKUP_VISUAL.COLOR, HEALTH_PICKUP_VISUAL.GLOW_COLOR]
      },
      SPARK_FX.MAX_ALIVE_PARTICLES
    );
    this.thrusterEmitter = this.scene.add.particles(0, 0, FX_TEXTURE_KEYS.SPARK, {
      frequency: THRUSTER_FX.FREQUENCY_MS,
      lifespan: THRUSTER_FX.LIFESPAN_MS,
      speed: { min: THRUSTER_FX.SPEED_MIN, max: THRUSTER_FX.SPEED_MAX },
      scale: { start: THRUSTER_FX.SCALE_START, end: THRUSTER_FX.SCALE_END },
      alpha: { start: THRUSTER_FX.ALPHA_START, end: 0 },
      color: [THRUSTER_FX.COLOR_START, THRUSTER_FX.COLOR_END],
      blendMode: Phaser.BlendModes.ADD,
      maxAliveParticles: THRUSTER_FX.MAX_ALIVE_PARTICLES,
      emitting: false
    });
    this.thrusterEmitter.setDepth(FX_DEPTHS.THRUSTER);
    this.debrisEmitter = this.createBurstEmitter(
      {
        speed: {
          min: PLAYER_DEATH_FX.DEBRIS_SPEED_MIN,
          max: PLAYER_DEATH_FX.DEBRIS_SPEED_MAX
        },
        lifespan: {
          min: PLAYER_DEATH_FX.DEBRIS_LIFESPAN_MIN_MS,
          max: PLAYER_DEATH_FX.DEBRIS_LIFESPAN_MAX_MS
        },
        scale: { start: PLAYER_DEATH_FX.DEBRIS_SCALE_START, end: 0 },
        color: [WHITE, PLAYER_FX.ACCENT_COLOR, PLAYER_FX.DAMAGE_COLOR]
      },
      PLAYER_DEATH_FX.DEBRIS_MAX_ALIVE_PARTICLES
    );
    this.deathFlashEmitter = this.createBurstEmitter(
      {
        speed: 0,
        lifespan: PLAYER_DEATH_FX.FLASH_LIFESPAN_MS,
        scale: { start: PLAYER_DEATH_FX.FLASH_SCALE_START, end: 0 },
        alpha: { start: PLAYER_DEATH_FX.FLASH_ALPHA_START, end: 0 }
      },
      1,
      FX_TEXTURE_KEYS.GLOW
    );
    this.bloomEmitter = this.createBurstEmitter(
      {
        speed: 0,
        lifespan: BLOOM_FX.LIFESPAN_MS,
        scale: { start: BLOOM_FX.SCALE_START, end: BLOOM_FX.SCALE_END },
        alpha: { start: BLOOM_FX.ALPHA_START, end: 0 }
      },
      BLOOM_FX.MAX_ALIVE_PARTICLES,
      FX_TEXTURE_KEYS.GLOW
    );
    this.stageClearEmitter = this.createBurstEmitter(
      {
        speed: {
          min: STAGE_CLEAR_FX.SPARK_SPEED_MIN,
          max: STAGE_CLEAR_FX.SPARK_SPEED_MAX
        },
        lifespan: {
          min: STAGE_CLEAR_FX.SPARK_LIFESPAN_MIN_MS,
          max: STAGE_CLEAR_FX.SPARK_LIFESPAN_MAX_MS
        },
        scale: { start: STAGE_CLEAR_FX.SPARK_SCALE_START, end: 0 },
        color: [WHITE, STAGE_CLEAR_FX.COLOR, EXPERIENCE_FX.GEM_COLOR]
      },
      STAGE_CLEAR_FX.SPARK_MAX_ALIVE_PARTICLES
    );
    this.allEmitters = [
      ...Object.values(this.explosionEmitters),
      this.killFlashEmitter,
      this.impactEmitter,
      this.enemyFireEmitter,
      this.playerDamageEmitter,
      this.muzzleEmitter,
      this.experienceEmitter,
      this.healEmitter,
      this.thrusterEmitter,
      this.debrisEmitter,
      this.deathFlashEmitter,
      this.bloomEmitter,
      this.stageClearEmitter
    ];

    for (let ringIndex = 0; ringIndex < RING_POOL_SIZE; ringIndex += 1) {
      this.rings.push(this.createRing());
    }

    for (let arcIndex = 0; arcIndex < CHAIN_ARC_FX.POOL_SIZE; arcIndex += 1) {
      this.arcs.push(this.createArc());
    }
  }

  /** Freeze all effects in place (pause menu, skill select, pop-ups). */
  setFrozen(isFrozen: boolean): void {
    if (this.isFrozen === isFrozen) {
      return;
    }

    this.isFrozen = isFrozen;

    for (const emitter of this.allEmitters) {
      if (isFrozen) {
        emitter.pause();
      } else {
        emitter.resume();
      }
    }
  }

  /** Attach the engine trail to the player ship, or detach it with `null`. */
  setThrusterTarget(target: Followable | null): void {
    this.thrusterTarget = target;
    this.thrusterEmitter.emitting = false;

    if (target) {
      this.lastThrusterX = target.x;
      this.lastThrusterY = target.y;
    }
  }

  update(delta: number): void {
    if (this.isFrozen) {
      return;
    }

    this.updateThruster();
    this.updateRings(delta);
    this.updateArcs(delta);
  }

  /** Remove everything currently on screen, e.g. when starting a new run. */
  clear(): void {
    this.phaseEcho.clear();
    for (const emitter of this.allEmitters) {
      emitter.killAll();
    }

    for (const ring of this.rings) {
      this.deactivateRing(ring);
    }

    for (const arc of this.arcs) {
      arc.remainingMs = 0;
      arc.image.setVisible(false);
    }

    this.setDesaturation(0);
  }

  destroy(): void {
    this.phaseEcho.destroy();
    for (const emitter of this.allEmitters) {
      emitter.destroy();
    }

    for (const ring of this.rings) {
      ring.image.destroy();
    }

    for (const arc of this.arcs) {
      arc.image.destroy();
    }

    this.setDesaturation(0);

    this.rings.length = 0;
    this.arcs.length = 0;
    this.thrusterTarget = null;
  }

  enemySpawnWarned(
    x: number,
    y: number,
    typeId: EnemyTypeId,
    radius: number
  ): void {
    this.playRing(
      x,
      y,
      ENEMY_FX_PALETTES[typeId].primary,
      isBossEnemyType(typeId)
        ? RING_FX_PRESETS.BOSS_SPAWN_WARNING
        : RING_FX_PRESETS.ENEMY_SPAWN_WARNING,
      radius / FX_REFERENCE_ENEMY_RADIUS
    );
  }

  enemySpawned(x: number, y: number, typeId: EnemyTypeId, radius: number): void {
    this.playRing(
      x,
      y,
      ENEMY_FX_PALETTES[typeId].primary,
      RING_FX_PRESETS.ENEMY_SPAWN,
      radius / FX_REFERENCE_ENEMY_RADIUS
    );
  }

  enemyHit(x: number, y: number, _typeId: EnemyTypeId): void {
    this.impactEmitter.explode(ENEMY_HIT_SPARK_COUNT, x, y);
  }

  enemyKilled(x: number, y: number, typeId: EnemyTypeId, radius: number): void {
    const sizeScale = radius / FX_REFERENCE_ENEMY_RADIUS;
    const particleCount = Math.min(
      EXPLOSION_FX.MAX_PARTICLE_COUNT,
      Math.round(EXPLOSION_FX.BASE_PARTICLE_COUNT * sizeScale)
    );
    const isLarge = radius >= LARGE_ENEMY_RADIUS;

    this.explosionEmitters[typeId].explode(particleCount, x, y);
    // Tint is read at emit time, so setting it right before `explode` colors
    // just this flash. One shared emitter serves every enemy type.
    this.killFlashEmitter.setParticleTint(ENEMY_FX_PALETTES[typeId].primary);
    this.killFlashEmitter.explode(1, x, y);
    this.playRing(
      x,
      y,
      ENEMY_FX_PALETTES[typeId].primary,
      RING_FX_PRESETS.ENEMY_DEATH,
      sizeScale
    );
    this.scene.cameras.main.shake(
      CAMERA_SHAKE.ENEMY_DEATH_MS,
      isLarge
        ? CAMERA_SHAKE.LARGE_ENEMY_DEATH_INTENSITY
        : CAMERA_SHAKE.ENEMY_DEATH_INTENSITY
    );
  }

  enemyLunged(x: number, y: number, typeId: EnemyTypeId, radius: number): void {
    this.playRing(
      x,
      y,
      ENEMY_FX_PALETTES[typeId].primary,
      RING_FX_PRESETS.ENEMY_LUNGE,
      radius / FX_REFERENCE_ENEMY_RADIUS
    );
  }

  bossPhaseChanged(
    x: number,
    y: number,
    typeId: EnemyTypeId,
    radius: number
  ): void {
    const sizeScale = radius / FX_REFERENCE_ENEMY_RADIUS;

    this.playRing(
      x,
      y,
      ENEMY_FX_PALETTES[typeId].primary,
      RING_FX_PRESETS.BOSS_PHASE_CHANGE,
      sizeScale
    );
    this.playBloom(x, y, ENEMY_FX_PALETTES[typeId].secondary);
    this.scene.cameras.main.shake(
      CAMERA_SHAKE.BOSS_PHASE_MS,
      CAMERA_SHAKE.BOSS_PHASE_INTENSITY,
      true
    );
  }

  bossPulled(x: number, y: number, typeId: EnemyTypeId, radius: number): void {
    this.playRing(
      x,
      y,
      ENEMY_FX_PALETTES[typeId].primary,
      RING_FX_PRESETS.BOSS_PULL,
      radius / FX_REFERENCE_ENEMY_RADIUS
    );
  }

  bossDefeated(x: number, y: number, typeId: EnemyTypeId, radius: number): void {
    const sizeScale = radius / FX_REFERENCE_ENEMY_RADIUS;
    const palette = ENEMY_FX_PALETTES[typeId];

    // Shockwaves of growing size, alternating the boss's two colours.
    for (let ringIndex = 0; ringIndex < BOSS_FX.DEATH_RING_COUNT; ringIndex += 1) {
      this.playRing(
        x,
        y,
        ringIndex % 2 === 0 ? palette.primary : palette.secondary,
        RING_FX_PRESETS.BOSS_DEATH,
        sizeScale * (1 + ringIndex * BOSS_FX.DEATH_RING_SCALE_STEP)
      );
    }

    // Extra explosions scattered across the hull, so it breaks up all over.
    for (let burstIndex = 0; burstIndex < BOSS_FX.DEATH_BURST_COUNT; burstIndex += 1) {
      this.explosionEmitters[typeId].explode(
        EXPLOSION_FX.BASE_PARTICLE_COUNT,
        x + Phaser.Math.Between(-radius, radius),
        y + Phaser.Math.Between(-radius, radius)
      );
    }

    this.playBloom(x, y, BOSS_FX.DEATH_FLASH_COLOR);
    this.scene.cameras.main.shake(
      CAMERA_SHAKE.BOSS_DEATH_MS,
      CAMERA_SHAKE.BOSS_DEATH_INTENSITY,
      true
    );
  }

  enemyFired(x: number, y: number, _typeId: EnemyTypeId): void {
    this.enemyFireEmitter.explode(ENEMY_FIRE_FX.PARTICLE_COUNT, x, y);
  }

  playerDamaged(x: number, y: number): void {
    this.playerDamageEmitter.explode(PLAYER_FX.DAMAGE_PARTICLE_COUNT, x, y);
    this.playRing(x, y, PLAYER_FX.DAMAGE_COLOR, RING_FX_PRESETS.PLAYER_DAMAGE);
    // `force: true` lets a hit interrupt a smaller kill shake already running.
    this.scene.cameras.main.shake(
      CAMERA_SHAKE.PLAYER_DAMAGE_MS,
      CAMERA_SHAKE.PLAYER_DAMAGE_INTENSITY,
      true
    );
  }

  playerDashed(x: number, y: number): void {
    this.phaseEcho.start(x, y);
  }

  weaponFired(x: number, y: number, directionX: number, directionY: number): void {
    const angleDegrees = Phaser.Math.RadToDeg(Math.atan2(directionY, directionX));

    this.muzzleAngle.min = angleDegrees - MUZZLE_FX.SPREAD_DEGREES;
    this.muzzleAngle.max = angleDegrees + MUZZLE_FX.SPREAD_DEGREES;
    this.muzzleEmitter.setEmitterAngle(this.muzzleAngle);
    this.muzzleEmitter.explode(MUZZLE_FX.PARTICLE_COUNT, x, y);
  }

  experienceCollected(x: number, y: number): void {
    this.experienceEmitter.explode(EXPERIENCE_FX.COLLECT_PARTICLE_COUNT, x, y);
  }

  /**
   * Phaser concept: the arc is one small glow image stretched into a beam.
   * Placing it at the midpoint, rotating it to face the target and setting its
   * display width to the distance draws a line with no Graphics redraw.
   */
  chainArced(fromX: number, fromY: number, toX: number, toY: number): void {
    const arc = this.arcs.find((candidate) => candidate.remainingMs <= 0);

    if (!arc) {
      return;
    }

    arc.remainingMs = CHAIN_ARC_FX.DURATION_MS;
    arc.image.setPosition((fromX + toX) / 2, (fromY + toY) / 2);
    arc.image.setRotation(Math.atan2(toY - fromY, toX - fromX));
    arc.image.setDisplaySize(
      Math.hypot(toX - fromX, toY - fromY),
      CHAIN_ARC_FX.THICKNESS
    );
    arc.image.setAlpha(1);
    arc.image.setVisible(true);
  }

  healthCollected(x: number, y: number): void {
    this.healEmitter.explode(HEALTH_PICKUP_VISUAL.COLLECT_PARTICLE_COUNT, x, y);
    this.playRing(
      x,
      y,
      HEALTH_PICKUP_VISUAL.COLOR,
      RING_FX_PRESETS.HEALTH_COLLECTED
    );
  }

  levelUp(x: number, y: number): void {
    this.experienceEmitter.explode(EXPERIENCE_FX.LEVEL_UP_PARTICLE_COUNT, x, y);
    this.playRing(x, y, EXPERIENCE_FX.GEM_COLOR, RING_FX_PRESETS.LEVEL_UP);
    this.playRing(
      x,
      y,
      EXPERIENCE_FX.LEVEL_UP_CORE_COLOR,
      RING_FX_PRESETS.LEVEL_UP_CORE
    );
  }

  /** Stage cleared: the ship flares once the last orb has reached it. */
  stageCleared(x: number, y: number): void {
    this.playBloom(x, y, STAGE_CLEAR_FX.COLOR);
    this.stageClearEmitter.explode(STAGE_COMPLETE_OUTRO.FLARE_PARTICLE_COUNT, x, y);
  }

  /** The ship breaks apart. The caller hides the ship itself. */
  playerDestroyed(x: number, y: number): void {
    this.deathFlashEmitter.explode(1, x, y);
    this.playBloom(x, y, PLAYER_FX.DAMAGE_COLOR);
    this.debrisEmitter.explode(GAME_OVER_OUTRO.DEBRIS_PARTICLE_COUNT, x, y);
    this.scene.cameras.main.shake(
      GAME_OVER_OUTRO.SHAKE_MS,
      GAME_OVER_OUTRO.SHAKE_INTENSITY,
      true
    );
  }

  /**
   * Drain colour from the whole arena. `amount` runs 0 (normal) to 1 (grey
   * and dimmed).
   *
   * Phaser concept: a camera filter is a shader pass over everything that
   * camera drew. It costs one extra full-screen draw per frame while it
   * exists, so it is created on first use and removed again at 0.
   */
  setDesaturation(amount: number): void {
    const filters = this.scene.cameras.main.filters;

    if (amount <= 0) {
      if (this.desaturationFilter) {
        filters.internal.remove(this.desaturationFilter, true);
        this.desaturationFilter = null;
      }

      return;
    }

    this.desaturationFilter ??= filters.internal.addColorMatrix();
    this.desaturationFilter.colorMatrix
      .grayscale(amount)
      .brightness(
        Phaser.Math.Linear(1, GAME_OVER_OUTRO.DESATURATED_BRIGHTNESS, amount),
        true
      );
  }

  /** A soft coloured glow that swells and fades; a gentler stand-in for a ring. */
  private playBloom(x: number, y: number, color: number): void {
    this.bloomEmitter.setParticleTint(color);
    this.bloomEmitter.explode(1, x, y);
  }

  private updateThruster(): void {
    const target = this.thrusterTarget;

    if (!target) {
      return;
    }

    const movedX = target.x - this.lastThrusterX;
    const movedY = target.y - this.lastThrusterY;
    const isMoving =
      Math.abs(movedX) > THRUSTER_FX.MOVING_EPSILON_PX ||
      Math.abs(movedY) > THRUSTER_FX.MOVING_EPSILON_PX;

    this.thrusterEmitter.setPosition(target.x, target.y);
    this.thrusterEmitter.emitting = isMoving;
    this.lastThrusterX = target.x;
    this.lastThrusterY = target.y;
  }

  private updateRings(delta: number): void {
    for (const ring of this.rings) {
      if (!ring.isActive) {
        continue;
      }

      ring.ageMs += delta;

      const progress = ring.ageMs / ring.preset.durationMs;

      if (progress >= 1) {
        this.deactivateRing(ring);
        continue;
      }

      // Ease-out: fast expansion that settles, which reads as an impact.
      const eased = 1 - (1 - progress) * (1 - progress);
      ring.image.setScale(
        Phaser.Math.Linear(ring.preset.startScale, ring.preset.endScale, eased) *
          ring.sizeScale
      );
      ring.image.setAlpha(
        Phaser.Math.Linear(ring.preset.startAlpha, ring.preset.endAlpha, progress)
      );
    }
  }

  private playRing(
    x: number,
    y: number,
    color: number,
    preset: RingFxPreset,
    sizeScale = 1
  ): void {
    const ring = this.rings.find((candidate) => !candidate.isActive);

    // Pool exhausted: skipping a cosmetic ring is better than allocating mid-fight.
    if (!ring) {
      return;
    }

    ring.isActive = true;
    ring.ageMs = 0;
    ring.preset = preset;
    ring.sizeScale = sizeScale;
    ring.image.setPosition(x, y);
    ring.image.setTint(color);
    ring.image.setScale(preset.startScale * sizeScale);
    ring.image.setAlpha(preset.startAlpha);
    ring.image.setVisible(true);
  }

  private updateArcs(delta: number): void {
    for (const arc of this.arcs) {
      if (arc.remainingMs <= 0) {
        continue;
      }

      arc.remainingMs -= delta;

      if (arc.remainingMs <= 0) {
        arc.image.setVisible(false);
        continue;
      }

      arc.image.setAlpha(arc.remainingMs / CHAIN_ARC_FX.DURATION_MS);
    }
  }

  private createArc(): Arc {
    const image = this.scene.add.image(0, 0, FX_TEXTURE_KEYS.SPARK);

    image.setTint(CHAIN_ARC_FX.COLOR);
    image.setBlendMode(Phaser.BlendModes.ADD);
    image.setDepth(FX_DEPTHS.PARTICLES);
    image.setVisible(false);

    return { image, remainingMs: 0 };
  }

  private deactivateRing(ring: Ring): void {
    ring.isActive = false;
    ring.image.setVisible(false);
  }

  private createRing(): Ring {
    const image = this.scene.add.image(0, 0, FX_TEXTURE_KEYS.RING);

    image.setBlendMode(Phaser.BlendModes.ADD);
    image.setDepth(FX_DEPTHS.RINGS);
    image.setVisible(false);

    return {
      image,
      isActive: false,
      ageMs: 0,
      sizeScale: 1,
      preset: RING_FX_PRESETS.ENEMY_DEATH
    };
  }

  private createExplosionEmitter(
    typeId: EnemyTypeId
  ): Phaser.GameObjects.Particles.ParticleEmitter {
    const palette = ENEMY_FX_PALETTES[typeId];

    return this.createBurstEmitter(
      {
        speed: { min: EXPLOSION_FX.SPEED_MIN, max: EXPLOSION_FX.SPEED_MAX },
        lifespan: {
          min: EXPLOSION_FX.LIFESPAN_MIN_MS,
          max: EXPLOSION_FX.LIFESPAN_MAX_MS
        },
        scale: { start: EXPLOSION_FX.SCALE_START, end: EXPLOSION_FX.SCALE_END },
        color: [palette.secondary, palette.primary, palette.primary]
      },
      EXPLOSION_FX.MAX_ALIVE_PARTICLES
    );
  }

  private createBurstEmitter(
    config: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig,
    maxAliveParticles: number,
    textureKey: string = FX_TEXTURE_KEYS.SPARK
  ): Phaser.GameObjects.Particles.ParticleEmitter {
    const emitter = this.scene.add.particles(0, 0, textureKey, {
      ...config,
      blendMode: Phaser.BlendModes.ADD,
      maxAliveParticles,
      emitting: false
    });

    emitter.setDepth(FX_DEPTHS.PARTICLES);

    return emitter;
  }
}
