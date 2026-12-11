import {
  ENEMY_TYPE_IDS,
  type EnemyTypeId
} from "../../../../shared/game-ids";
import bastionTextureUrl from "../../../../../assets/enemies/bastion.png?url";
import chaserTextureUrl from "../../../../../assets/enemies/chaser.png?url";
import cinderTextureUrl from "../../../../../assets/enemies/cinder.png?url";
import gunnerTextureUrl from "../../../../../assets/enemies/gunner.png?url";
import pulsarTextureUrl from "../../../../../assets/enemies/pulsar.png?url";
import bastionPreviewUrl from "../../../../../assets/enemies/previews/bastion-preview.png?url";
import chaserPreviewUrl from "../../../../../assets/enemies/previews/chaser-preview.png?url";
import cinderPreviewUrl from "../../../../../assets/enemies/previews/cinder-preview.png?url";
import gunnerPreviewUrl from "../../../../../assets/enemies/previews/gunner-preview.png?url";
import pulsarPreviewUrl from "../../../../../assets/enemies/previews/pulsar-preview.png?url";
import rusherPreviewUrl from "../../../../../assets/enemies/previews/rusher-preview.png?url";
import rusherTextureUrl from "../../../../../assets/enemies/rusher.png?url";
import voidHeartPreviewUrl from "../../../../../assets/enemies/previews/voidheart-preview.png?url";
import tankPreviewUrl from "../../../../../assets/enemies/previews/tank-preview.png?url";
import voidHeartTextureUrl from "../../../../../assets/enemies/voidheart.png?url";
import tankTextureUrl from "../../../../../assets/enemies/tank.png?url";
import wardenPreviewUrl from "../../../../../assets/enemies/previews/warden-preview.png?url";
import wardenTextureUrl from "../../../../../assets/enemies/warden.png?url";
import {
  aimedShot,
  burst,
  fan,
  gapSweep,
  ring,
  ringVolley,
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

/** A boss is announced for longer than a normal enemy: it is the main event. */
export const BOSS_SPAWN_TELEGRAPH_MS = 1800;
/** Gap between the top wall and a boss when it appears. */
export const BOSS_SPAWN_TOP_MARGIN = 110;
/** Breathing room after a boss changes phase, before its new attacks start. */
export const BOSS_PHASE_CHANGE_PAUSE_MS = 1400;

export const ENEMY_SEPARATION_RADIUS_MULTIPLIER = 1.175;
export const ENEMY_SEPARATION_STRENGTH = 0.5;
/**
 * Two overlapping ships normally take one share each of the push that
 * separates them. A boss takes none, so the other ship takes both.
 */
export const ENEMY_SEPARATION_FULL_PUSH_SHARE = 2;
export const ENEMY_OVERLAP_FALLBACK_DISTANCE = 1;

export const ENEMY_MOVEMENT_KINDS = {
  CHASE: "chase",
  KEEP_RANGE: "keepRange",
  WANDER: "wander",
  HOLD: "hold",
  LUNGE: "lunge"
} as const;

/** What a lunging enemy is doing right now. */
export const ENEMY_LUNGE_PHASES = {
  /** Circling the player, waiting for the next lunge. */
  CRUISING: "cruising",
  /** Stopped, with its path drawn on the arena. This is the warning. */
  AIMING: "aiming",
  /** Flying down that path. */
  LUNGING: "lunging"
} as const;

export type EnemyLungePhase =
  (typeof ENEMY_LUNGE_PHASES)[keyof typeof ENEMY_LUNGE_PHASES];

/**
 * A boss's pull stops this far short of its hull, so being dragged in can
 * never cause a collision on its own.
 */
export const BOSS_PULL_SAFE_GAP = 48;
/** How often a pulling boss shows a ring closing in on it. */
export const BOSS_PULL_RING_INTERVAL_MS = 850;

/** Within this distance of its post a holding enemy counts as arrived. */
export const ENEMY_HOLD_ARRIVAL_DISTANCE = 4;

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
    }
  | {
      /**
       * Fly to one spot and stay there. The spot is a fraction of the arena's
       * width and height, so it is the same place at any window size.
       */
      kind: typeof ENEMY_MOVEMENT_KINDS.HOLD;
      xRatio: number;
      yRatio: number;
    }
  | {
      /**
       * Circle the player like `keepRange`, then every so often stop, aim and
       * lunge in a straight line through where the player was standing.
       */
      kind: typeof ENEMY_MOVEMENT_KINDS.LUNGE;
      preferredRange: number;
      rangeTolerance: number;
      strafeSpeedRatio: number;
      /** Time spent circling between lunges. */
      lungeCooldownMs: number;
      /** How long it stops and shows its path before it goes. */
      lungeWindupMs: number;
      lungeSpeed: number;
      /** How far past the player's position the lunge carries. */
      lungeOvershoot: number;
      /** While lunging it sheds a bullet to each side this often. */
      trailIntervalMs: number;
      trailBulletSpeed: number;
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

/**
 * One stage of a boss fight. When the boss's health falls to `healthRatio`
 * of its maximum, it switches to this phase's speed, movement and attacks.
 */
export type BossPhaseDefinition = {
  /** 1 for the opening phase; later phases use smaller values, e.g. 0.5. */
  healthRatio: number;
  moveSpeed: number;
  movement: EnemyMovementDefinition;
  attack: EnemyAttackDefinition;
  /**
   * Pixels per second the player is dragged toward the boss during this
   * phase. Leave it out for no pull.
   */
  pullSpeed?: number;
};

export type BossDefinition = {
  /** In fight order: the first phase starts at full health. */
  phases: readonly [BossPhaseDefinition, ...BossPhaseDefinition[]];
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
  /**
   * When set, the sprite turns steadily at this rate instead of facing the
   * player. Suits round hulls with no obvious front.
   */
  spinRadiansPerSecond?: number;
  /**
   * Present only on bosses. A boss is an ordinary enemy in the same pool, plus
   * phases, a health bar on the HUD and a few rules of its own (it appears at
   * the top of the arena, is not pushed around, and ends its wave when it dies).
   */
  boss?: BossDefinition;
};

type BossOptions<Id extends EnemyTypeId> = Omit<
  EnemyDefinition,
  "id" | "moveSpeed" | "movement" | "attack" | "boss"
> & {
  id: Id;
  phases: BossDefinition["phases"];
};

/**
 * Builds a boss definition. The opening phase also fills in the ordinary
 * `moveSpeed`, `movement` and `attack` fields, so a boss is written once.
 */
const defineBoss = <Id extends EnemyTypeId>({
  phases,
  ...enemy
}: BossOptions<Id>) => ({
  ...enemy,
  moveSpeed: phases[0].moveSpeed,
  movement: phases[0].movement,
  attack: phases[0].attack,
  boss: { phases }
});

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

/** Where the Bastion parks: dead centre, a little above the middle. */
const BASTION_POST = {
  kind: ENEMY_MOVEMENT_KINDS.HOLD,
  xRatio: 0.5,
  yRatio: 0.42
} as const satisfies EnemyMovementDefinition;

/** Where the Void Heart sits: the exact centre, so its pull has no safe side. */
const VOID_HEART_POST = {
  kind: ENEMY_MOVEMENT_KINDS.HOLD,
  xRatio: 0.5,
  yRatio: 0.5
} as const satisfies EnemyMovementDefinition;

/** Shared by Cinder's phases; each phase overrides the timings it changes. */
const CINDER_LUNGE = {
  kind: ENEMY_MOVEMENT_KINDS.LUNGE,
  preferredRange: 300,
  rangeTolerance: 50,
  strafeSpeedRatio: 1,
  lungeCooldownMs: 3600,
  lungeWindupMs: 750,
  lungeSpeed: 900,
  lungeOvershoot: 220,
  trailIntervalMs: 55,
  trailBulletSpeed: 60
} as const satisfies EnemyMovementDefinition;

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
  },
  // Stage 1 boss: a gunship that teaches every pattern met so far, one at a
  // time, then mixes them once it is hurt.
  [ENEMY_TYPE_IDS.WARDEN]: defineBoss({
    id: ENEMY_TYPE_IDS.WARDEN,
    name: "Warden",
    intel: {
      description: "The gunship guarding the Outer Rim. It holds its distance and rakes the arena with fans and rings. Below half hull it speeds up and adds spirals.",
      speed: "Slow",
      behavior: "Keeps range, two phases",
      threat: "Boss"
    },
    radius: 58,
    maxHealth: 45,
    experienceOrbCount: 12,
    experienceValuePerOrb: 1,
    healthDropChance: 0,
    phases: [
      {
        healthRatio: 1,
        moveSpeed: 70,
        movement: {
          kind: ENEMY_MOVEMENT_KINDS.KEEP_RANGE,
          preferredRange: 360,
          rangeTolerance: 60,
          strafeSpeedRatio: 0.7
        },
        attack: {
          cooldownMs: 1800,
          firstVolleyDelayMs: 900,
          firstVolleyJitterMs: 0,
          windupMs: 600,
          patterns: [
            fan({ bulletCount: 5, spreadRadians: 0.9, bulletSpeed: 210 }),
            burst({ bulletSpeed: 280, shotCount: 4, shotIntervalMs: 130 }),
            ring({ bulletCount: 14, bulletSpeed: 150 })
          ]
        }
      },
      {
        healthRatio: 0.5,
        moveSpeed: 100,
        movement: {
          kind: ENEMY_MOVEMENT_KINDS.KEEP_RANGE,
          preferredRange: 330,
          rangeTolerance: 60,
          strafeSpeedRatio: 0.9
        },
        attack: {
          cooldownMs: 1350,
          firstVolleyDelayMs: 0,
          firstVolleyJitterMs: 0,
          windupMs: 480,
          patterns: [
            fan({ bulletCount: 7, spreadRadians: 1.2, bulletSpeed: 230 }),
            ring({ bulletCount: 16, bulletSpeed: 155 }),
            ring({ bulletCount: 16, bulletSpeed: 155, gapAtTarget: true }),
            spiral({
              armCount: 4,
              shotCount: 10,
              shotIntervalMs: 100,
              turnRadiansPerShot: 0.18,
              bulletSpeed: 180
            })
          ]
        }
      }
    ]
  }),
  // Stage 2 boss: a fortress. It never chases; it parks in the middle and
  // fills the arena, so the fight is about reading rings, not about distance.
  [ENEMY_TYPE_IDS.BASTION]: defineBoss({
    id: ENEMY_TYPE_IDS.BASTION,
    name: "Bastion",
    intel: {
      description: "A fortress that parks in the middle of the arena and never moves again. Its rings come in staggered sets, then in spirals. There is always a gap: find it and step through.",
      speed: "Stationary",
      behavior: "Holds the centre, three phases",
      threat: "Boss"
    },
    radius: 72,
    maxHealth: 110,
    experienceOrbCount: 16,
    experienceValuePerOrb: 1,
    healthDropChance: 0,
    spinRadiansPerSecond: 0.25,
    phases: [
      {
        healthRatio: 1,
        moveSpeed: 90,
        movement: BASTION_POST,
        attack: {
          cooldownMs: 2000,
          firstVolleyDelayMs: 1400,
          firstVolleyJitterMs: 0,
          windupMs: 650,
          patterns: [
            ring({ bulletCount: 18, bulletSpeed: 140 }),
            ring({ bulletCount: 18, bulletSpeed: 140, gapAtTarget: true }),
            fan({ bulletCount: 9, spreadRadians: 1.6, bulletSpeed: 200 })
          ]
        }
      },
      {
        healthRatio: 0.6,
        moveSpeed: 90,
        movement: BASTION_POST,
        attack: {
          cooldownMs: 2300,
          firstVolleyDelayMs: 0,
          firstVolleyJitterMs: 0,
          windupMs: 600,
          patterns: [
            spiral({
              armCount: 5,
              shotCount: 14,
              shotIntervalMs: 120,
              turnRadiansPerShot: 0.16,
              bulletSpeed: 160
            }),
            ringVolley({
              bulletCount: 16,
              ringCount: 3,
              ringIntervalMs: 380,
              bulletSpeed: 150
            }),
            spiral({
              armCount: 5,
              shotCount: 14,
              shotIntervalMs: 120,
              turnRadiansPerShot: -0.16,
              bulletSpeed: 160
            })
          ]
        }
      },
      {
        healthRatio: 0.25,
        moveSpeed: 90,
        movement: BASTION_POST,
        attack: {
          cooldownMs: 1900,
          firstVolleyDelayMs: 0,
          firstVolleyJitterMs: 0,
          windupMs: 500,
          patterns: [
            ringVolley({
              bulletCount: 18,
              ringCount: 4,
              ringIntervalMs: 320,
              bulletSpeed: 165
            }),
            fan({ bulletCount: 11, spreadRadians: 2, bulletSpeed: 220 }),
            spiral({
              armCount: 6,
              shotCount: 16,
              shotIntervalMs: 95,
              turnRadiansPerShot: 0.14,
              bulletSpeed: 175
            })
          ]
        }
      }
    ]
  }),
  // Stage 3 boss: the opposite of the Bastion. It is fast, it never stops
  // circling, and its main attack is its own hull.
  [ENEMY_TYPE_IDS.CINDER]: defineBoss({
    id: ENEMY_TYPE_IDS.CINDER,
    name: "Cinder",
    intel: {
      description: "A fast striker that circles you, then stops and draws a line across the arena. A moment later it flies down that line, shedding embers to both sides. Step off the line, then mind the embers.",
      speed: "Very fast",
      behavior: "Circles, then lunges; three phases",
      threat: "Boss"
    },
    radius: 46,
    maxHealth: 140,
    experienceOrbCount: 18,
    experienceValuePerOrb: 1,
    healthDropChance: 0,
    phases: [
      {
        healthRatio: 1,
        moveSpeed: 150,
        movement: CINDER_LUNGE,
        attack: {
          cooldownMs: 1700,
          firstVolleyDelayMs: 900,
          firstVolleyJitterMs: 0,
          windupMs: 450,
          patterns: [
            burst({ bulletSpeed: 320, shotCount: 5, shotIntervalMs: 110 }),
            fan({ bulletCount: 5, spreadRadians: 0.8, bulletSpeed: 250 })
          ]
        }
      },
      {
        healthRatio: 0.65,
        moveSpeed: 185,
        movement: {
          ...CINDER_LUNGE,
          lungeCooldownMs: 2900,
          lungeWindupMs: 620,
          lungeSpeed: 1000
        },
        attack: {
          cooldownMs: 1400,
          firstVolleyDelayMs: 0,
          firstVolleyJitterMs: 0,
          windupMs: 400,
          patterns: [
            fan({ bulletCount: 7, spreadRadians: 1, bulletSpeed: 265 }),
            burst({ bulletSpeed: 340, shotCount: 7, shotIntervalMs: 95 }),
            ring({ bulletCount: 14, bulletSpeed: 190 })
          ]
        }
      },
      {
        healthRatio: 0.3,
        moveSpeed: 215,
        movement: {
          ...CINDER_LUNGE,
          lungeCooldownMs: 2200,
          lungeWindupMs: 520,
          lungeSpeed: 1100,
          trailIntervalMs: 40
        },
        attack: {
          cooldownMs: 1150,
          firstVolleyDelayMs: 0,
          firstVolleyJitterMs: 0,
          windupMs: 350,
          patterns: [
            fan({ bulletCount: 9, spreadRadians: 1.2, bulletSpeed: 280 }),
            ring({ bulletCount: 16, bulletSpeed: 200, gapAtTarget: true }),
            burst({ bulletSpeed: 360, shotCount: 8, shotIntervalMs: 85 })
          ]
        }
      }
    ]
  }),
  // Stage 4 boss, the last fight. From its second phase it drags the player
  // inward, toward the place where its bullets are closest together.
  [ENEMY_TYPE_IDS.VOID_HEART]: defineBoss({
    id: ENEMY_TYPE_IDS.VOID_HEART,
    name: "Void Heart",
    intel: {
      description: "It sits at the centre of the arena and fires in every direction. Its rings have one opening that sweeps around it: travel with the opening. Once wounded it starts to pull you in, and it does not stop.",
      speed: "Stationary",
      behavior: "Holds the centre, pulls you in; three phases",
      threat: "Boss"
    },
    radius: 78,
    maxHealth: 220,
    experienceOrbCount: 24,
    experienceValuePerOrb: 1,
    healthDropChance: 0,
    spinRadiansPerSecond: 0.6,
    phases: [
      {
        healthRatio: 1,
        moveSpeed: 80,
        movement: VOID_HEART_POST,
        attack: {
          cooldownMs: 2300,
          firstVolleyDelayMs: 2400,
          firstVolleyJitterMs: 0,
          windupMs: 650,
          patterns: [
            spiral({
              armCount: 4,
              shotCount: 18,
              shotIntervalMs: 110,
              turnRadiansPerShot: 0.2,
              bulletSpeed: 150
            }),
            gapSweep({
              bulletCount: 13,
              gapRadians: 1.1,
              shotCount: 8,
              shotIntervalMs: 170,
              turnRadiansPerShot: 0.09,
              bulletSpeed: 150
            }),
            ringVolley({
              bulletCount: 16,
              ringCount: 3,
              ringIntervalMs: 400,
              bulletSpeed: 140
            })
          ]
        }
      },
      {
        healthRatio: 0.6,
        moveSpeed: 80,
        movement: VOID_HEART_POST,
        pullSpeed: 55,
        attack: {
          cooldownMs: 2100,
          firstVolleyDelayMs: 0,
          firstVolleyJitterMs: 0,
          windupMs: 550,
          patterns: [
            spiral({
              armCount: 6,
              shotCount: 18,
              shotIntervalMs: 100,
              turnRadiansPerShot: 0.15,
              bulletSpeed: 160
            }),
            gapSweep({
              bulletCount: 14,
              gapRadians: 1,
              shotCount: 10,
              shotIntervalMs: 160,
              turnRadiansPerShot: -0.1,
              bulletSpeed: 160
            }),
            spiral({
              armCount: 6,
              shotCount: 18,
              shotIntervalMs: 100,
              turnRadiansPerShot: -0.15,
              bulletSpeed: 160
            }),
            fan({ bulletCount: 11, spreadRadians: 2.2, bulletSpeed: 230 })
          ]
        }
      },
      {
        healthRatio: 0.25,
        moveSpeed: 80,
        movement: VOID_HEART_POST,
        pullSpeed: 85,
        attack: {
          cooldownMs: 1800,
          firstVolleyDelayMs: 0,
          firstVolleyJitterMs: 0,
          windupMs: 450,
          patterns: [
            ringVolley({
              bulletCount: 18,
              ringCount: 4,
              ringIntervalMs: 300,
              bulletSpeed: 170
            }),
            gapSweep({
              bulletCount: 15,
              gapRadians: 0.9,
              shotCount: 12,
              shotIntervalMs: 140,
              turnRadiansPerShot: 0.1,
              bulletSpeed: 175
            }),
            spiral({
              armCount: 7,
              shotCount: 20,
              shotIntervalMs: 90,
              turnRadiansPerShot: 0.13,
              bulletSpeed: 175
            }),
            gapSweep({
              bulletCount: 15,
              gapRadians: 0.9,
              shotCount: 12,
              shotIntervalMs: 140,
              turnRadiansPerShot: -0.1,
              bulletSpeed: 175
            })
          ]
        }
      }
    ]
  })
} as const satisfies Record<EnemyTypeId, EnemyDefinition>;

/** Looks an enemy up as the general type, so optional fields can be read. */
export const getEnemyDefinition = (enemyTypeId: EnemyTypeId): EnemyDefinition =>
  ENEMY_DEFINITIONS[enemyTypeId];

export const isBossEnemyType = (enemyTypeId: EnemyTypeId): boolean =>
  getEnemyDefinition(enemyTypeId).boss !== undefined;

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
  },
  [ENEMY_TYPE_IDS.WARDEN]: {
    textureKey: "warden",
    textureUrl: wardenTextureUrl,
    previewUrl: wardenPreviewUrl,
    animationKey: "warden-move",
    frameWidth: 176,
    frameHeight: 176,
    frameStart: 0,
    frameEnd: 7,
    frameRate: 8,
    repeat: -1,
    displaySize: 176,
    forwardRotationOffsetRadians: Math.PI / 2
  },
  [ENEMY_TYPE_IDS.BASTION]: {
    textureKey: "bastion",
    textureUrl: bastionTextureUrl,
    previewUrl: bastionPreviewUrl,
    animationKey: "bastion-move",
    frameWidth: 208,
    frameHeight: 208,
    frameStart: 0,
    frameEnd: 7,
    frameRate: 8,
    repeat: -1,
    displaySize: 208,
    forwardRotationOffsetRadians: Math.PI / 2
  },
  [ENEMY_TYPE_IDS.CINDER]: {
    textureKey: "cinder",
    textureUrl: cinderTextureUrl,
    previewUrl: cinderPreviewUrl,
    animationKey: "cinder-move",
    frameWidth: 168,
    frameHeight: 168,
    frameStart: 0,
    frameEnd: 7,
    frameRate: 10,
    repeat: -1,
    displaySize: 150,
    forwardRotationOffsetRadians: Math.PI / 2
  },
  [ENEMY_TYPE_IDS.VOID_HEART]: {
    textureKey: "voidheart",
    textureUrl: voidHeartTextureUrl,
    previewUrl: voidHeartPreviewUrl,
    animationKey: "voidheart-move",
    frameWidth: 224,
    frameHeight: 224,
    frameStart: 0,
    frameEnd: 7,
    frameRate: 8,
    repeat: -1,
    displaySize: 224,
    forwardRotationOffsetRadians: Math.PI / 2
  }
} as const satisfies Record<EnemyTypeId, EnemySpriteDefinition>;
