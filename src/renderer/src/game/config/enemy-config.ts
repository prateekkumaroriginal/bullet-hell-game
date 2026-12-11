import {
  ENEMY_TYPE_IDS,
  type EnemyTypeId
} from "../../../../shared/game-ids";
import chaserTextureUrl from "../../../../../assets/enemies/chaser.png?url";
import gunnerTextureUrl from "../../../../../assets/enemies/gunner.png?url";
import pulsarTextureUrl from "../../../../../assets/enemies/pulsar.png?url";
import chaserPreviewUrl from "../../../../../assets/enemies/previews/chaser-preview.png?url";
import gunnerPreviewUrl from "../../../../../assets/enemies/previews/gunner-preview.png?url";
import pulsarPreviewUrl from "../../../../../assets/enemies/previews/pulsar-preview.png?url";
import rusherPreviewUrl from "../../../../../assets/enemies/previews/rusher-preview.png?url";
import rusherTextureUrl from "../../../../../assets/enemies/rusher.png?url";
import tankPreviewUrl from "../../../../../assets/enemies/previews/tank-preview.png?url";
import tankTextureUrl from "../../../../../assets/enemies/tank.png?url";
import {
  aimedShot,
  fan,
  ring,
  spiral,
  type BulletPatternDefinition
} from "./bullet-pattern-config";

export { ENEMY_TYPE_IDS, type EnemyTypeId };

export const ENEMY_POOL_SIZE = 48;
export const ENEMY_INTRO_DELAY_MS = 1000;

/**
 * How long an enemy is announced before it can act. During this time it is
 * a harmless, half-faded shape inside a closing ring: it cannot move, shoot,
 * hurt the player or be shot. This is what stops an enemy from appearing on
 * top of the ship with no warning.
 */
export const ENEMY_SPAWN_TELEGRAPH_MS = 700;
/** Opacity the fading-in enemy reaches just before it becomes solid. */
export const ENEMY_SPAWN_TELEGRAPH_MAX_ALPHA = 0.55;

export const ENEMY_SEPARATION_RADIUS_MULTIPLIER = 1.175;
export const ENEMY_SEPARATION_STRENGTH = 0.5;
export const ENEMY_OVERLAP_FALLBACK_DISTANCE = 1;

export const ENEMY_MOVEMENT_KINDS = {
  CHASE: "chase",
  KEEP_RANGE: "keepRange",
  WANDER: "wander"
} as const;

/** A wandering enemy never picks a destination closer to a wall than this. */
export const ENEMY_WANDER_MARGIN = 140;
/** Within this distance of its destination a wanderer picks the next one. */
export const ENEMY_WANDER_ARRIVAL_DISTANCE = 12;

/** How an enemy moves. Each kind is handled in `EnemyPool`. */
export type EnemyMovementDefinition =
  | {
      /** Fly straight at the player. */
      kind: typeof ENEMY_MOVEMENT_KINDS.CHASE;
    }
  | {
      /** Hold a firing distance: close in, back off, or circle the player. */
      kind: typeof ENEMY_MOVEMENT_KINDS.KEEP_RANGE;
      /** Distance from the player the enemy tries to hold. */
      preferredRange: number;
      /** How far from `preferredRange` it may be before it corrects. */
      rangeTolerance: number;
      /** Sideways speed while in range, as a fraction of `moveSpeed`. */
      strafeSpeedRatio: number;
    }
  | {
      /** Ignore the player and drift between random points in the arena. */
      kind: typeof ENEMY_MOVEMENT_KINDS.WANDER;
    };

export type EnemyAttackDefinition = {
  /** Time between volleys. */
  cooldownMs: number;
  /** Wait after spawning before the first volley. */
  firstVolleyDelayMs: number;
  /** Random extra wait on the first volley, so a group does not fire as one. */
  firstVolleyJitterMs: number;
  /**
   * Charge-up shown before every volley. The enemy glows at its muzzle for
   * this long, then fires. This is the player's cue to start moving.
   */
  windupMs: number;
  /** Volleys cycle through this list in order. */
  patterns: readonly BulletPatternDefinition[];
};

export type EnemyDefinition = {
  id: EnemyTypeId;
  name: string;
  intel: {
    description: string;
    speed: string;
    behavior: string;
    threat: string;
  };
  radius: number;
  moveSpeed: number;
  maxHealth: number;
  experienceOrbCount: number;
  experienceValuePerOrb: number;
  /** Chance, 0 to 1, that this enemy leaves a repair pickup when destroyed. */
  healthDropChance: number;
  movement: EnemyMovementDefinition;
  /** Present only on enemies that shoot. */
  attack?: EnemyAttackDefinition;
};

const CHASE_MOVEMENT = {
  kind: ENEMY_MOVEMENT_KINDS.CHASE
} as const satisfies EnemyMovementDefinition;

export type EnemySpriteDefinition = {
  textureKey: string;
  textureUrl: string;
  previewUrl: string;
  animationKey: string;
  frameWidth: number;
  frameHeight: number;
  frameStart: number;
  frameEnd: number;
  frameRate: number;
  repeat: number;
  displaySize: number;
  forwardRotationOffsetRadians: number;
};

export const ENEMY_DEFINITIONS = {
  [ENEMY_TYPE_IDS.CHASER]: {
    id: ENEMY_TYPE_IDS.CHASER,
    name: "Chaser",
    intel: {
      description: "Tracks directly toward you. Circle wide before the arena gets crowded.",
      speed: "Fast",
      behavior: "Tracks player",
      threat: "Moderate"
    },
    radius: 18,
    moveSpeed: 95,
    maxHealth: 2,
    experienceOrbCount: 1,
    experienceValuePerOrb: 1,
    healthDropChance: 0.04,
    movement: CHASE_MOVEMENT
  },
  [ENEMY_TYPE_IDS.RUSHER]: {
    id: ENEMY_TYPE_IDS.RUSHER,
    name: "Rusher",
    intel: {
      description: "Fast and fragile. Clear space early so it cannot force a panic turn.",
      speed: "Very fast",
      behavior: "Rushes player",
      threat: "High"
    },
    radius: 13,
    moveSpeed: 150,
    maxHealth: 1,
    experienceOrbCount: 1,
    experienceValuePerOrb: 1,
    healthDropChance: 0.04,
    movement: CHASE_MOVEMENT
  },
  [ENEMY_TYPE_IDS.TANK]: {
    id: ENEMY_TYPE_IDS.TANK,
    name: "Tank",
    intel: {
      description: "Slow, heavy, and worth more experience. Kite it while thinning the smaller enemies.",
      speed: "Slow",
      behavior: "Absorbs fire",
      threat: "Severe"
    },
    radius: 42,
    moveSpeed: 58,
    maxHealth: 6,
    experienceOrbCount: 3,
    experienceValuePerOrb: 1,
    healthDropChance: 0.25,
    movement: CHASE_MOVEMENT
  },
  [ENEMY_TYPE_IDS.GUNNER]: {
    id: ENEMY_TYPE_IDS.GUNNER,
    name: "Gunner",
    intel: {
      description: "Holds its distance and fires aimed shots. Keep moving sideways, then close in to finish it.",
      speed: "Slow",
      behavior: "Keeps range, fires",
      threat: "High"
    },
    radius: 20,
    moveSpeed: 80,
    maxHealth: 3,
    experienceOrbCount: 2,
    experienceValuePerOrb: 1,
    healthDropChance: 0.1,
    movement: {
      kind: ENEMY_MOVEMENT_KINDS.KEEP_RANGE,
      preferredRange: 320,
      rangeTolerance: 50,
      strafeSpeedRatio: 0.55
    },
    attack: {
      cooldownMs: 2200,
      firstVolleyDelayMs: 1200,
      firstVolleyJitterMs: 800,
      windupMs: 450,
      // Two aimed shots, then a three-bullet fan that punishes standing still.
      patterns: [
        aimedShot({ bulletSpeed: 250 }),
        aimedShot({ bulletSpeed: 250 }),
        fan({ bulletCount: 3, spreadRadians: 0.5, bulletSpeed: 230 })
      ]
    }
  },
  [ENEMY_TYPE_IDS.PULSAR]: {
    id: ENEMY_TYPE_IDS.PULSAR,
    name: "Pulsar",
    intel: {
      description: "Drifts through the arena firing rings in every direction. Find the gap in each ring and slip through it.",
      speed: "Very slow",
      behavior: "Roams, fires rings",
      threat: "High"
    },
    radius: 26,
    moveSpeed: 45,
    maxHealth: 5,
    experienceOrbCount: 3,
    experienceValuePerOrb: 1,
    healthDropChance: 0.2,
    movement: { kind: ENEMY_MOVEMENT_KINDS.WANDER },
    attack: {
      cooldownMs: 2600,
      firstVolleyDelayMs: 1000,
      firstVolleyJitterMs: 600,
      windupMs: 600,
      // Two rings whose gaps do not line up, then a short three-armed spiral.
      patterns: [
        ring({ bulletCount: 10, bulletSpeed: 150 }),
        ring({ bulletCount: 10, bulletSpeed: 150, gapAtTarget: true }),
        spiral({
          armCount: 3,
          shotCount: 8,
          shotIntervalMs: 110,
          turnRadiansPerShot: 0.2,
          bulletSpeed: 170
        })
      ]
    }
  }
} as const satisfies Record<EnemyTypeId, EnemyDefinition>;

export const ENEMY_SPRITE_DEFINITIONS = {
  [ENEMY_TYPE_IDS.CHASER]: {
    textureKey: "chaser",
    textureUrl: chaserTextureUrl,
    previewUrl: chaserPreviewUrl,
    animationKey: "chaser-move",
    frameWidth: 48,
    frameHeight: 48,
    frameStart: 0,
    frameEnd: 7,
    frameRate: 8,
    repeat: -1,
    displaySize: 48,
    forwardRotationOffsetRadians: Math.PI / 2
  },
  [ENEMY_TYPE_IDS.RUSHER]: {
    textureKey: "rusher",
    textureUrl: rusherTextureUrl,
    previewUrl: rusherPreviewUrl,
    animationKey: "rusher-move",
    frameWidth: 50,
    frameHeight: 50,
    frameStart: 0,
    frameEnd: 7,
    frameRate: 12,
    repeat: -1,
    displaySize: 50,
    forwardRotationOffsetRadians: Math.PI / 2
  },
  [ENEMY_TYPE_IDS.TANK]: {
    textureKey: "tank",
    textureUrl: tankTextureUrl,
    previewUrl: tankPreviewUrl,
    animationKey: "tank-move",
    frameWidth: 84,
    frameHeight: 84,
    frameStart: 0,
    frameEnd: 7,
    frameRate: 8,
    repeat: -1,
    displaySize: 84,
    forwardRotationOffsetRadians: Math.PI / 2
  },
  [ENEMY_TYPE_IDS.GUNNER]: {
    textureKey: "gunner",
    textureUrl: gunnerTextureUrl,
    previewUrl: gunnerPreviewUrl,
    animationKey: "gunner-move",
    frameWidth: 54,
    frameHeight: 54,
    frameStart: 0,
    frameEnd: 7,
    frameRate: 8,
    repeat: -1,
    displaySize: 54,
    forwardRotationOffsetRadians: Math.PI / 2
  },
  [ENEMY_TYPE_IDS.PULSAR]: {
    textureKey: "pulsar",
    textureUrl: pulsarTextureUrl,
    previewUrl: pulsarPreviewUrl,
    animationKey: "pulsar-move",
    frameWidth: 64,
    frameHeight: 64,
    frameStart: 0,
    frameEnd: 7,
    frameRate: 8,
    repeat: -1,
    displaySize: 64,
    forwardRotationOffsetRadians: Math.PI / 2
  }
} as const satisfies Record<EnemyTypeId, EnemySpriteDefinition>;
