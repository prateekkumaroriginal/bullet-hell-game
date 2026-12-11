import { type WaveDefinition } from "./wave-config";
import { ENEMY_TYPE_IDS } from "./enemy-config";

export const STAGE_IDS = {
  STAGE_1: "stage-1",
  STAGE_2: "stage-2",
  STAGE_3: "stage-3",
  STAGE_4: "stage-4",
} as const;

export type StageId = (typeof STAGE_IDS)[keyof typeof STAGE_IDS];

export type StageDefinition = {
  id: StageId;
  name: string;
  order: number;
  waves: readonly WaveDefinition[];
};

export const STAGE_DEFINITIONS = [
  {
    id: STAGE_IDS.STAGE_1,
    name: "Outer Rim",
    order: 1,
    waves: [
      {
        spawns: [{ enemyTypeId: ENEMY_TYPE_IDS.CHASER, count: 4 }],
        spawnCooldownMs: 900,
      },
      {
        spawns: [{ enemyTypeId: ENEMY_TYPE_IDS.CHASER, count: 7 }],
        spawnCooldownMs: 800,
      },
      {
        spawns: [
          { enemyTypeId: ENEMY_TYPE_IDS.CHASER, count: 8 },
          {
            enemyTypeId: ENEMY_TYPE_IDS.GUNNER,
            count: 2,
            delayMs: 2400,
            spawnCooldownMs: 1800,
          },
        ],
        spawnCooldownMs: 700,
      },
      // Boss wave: the Warden, with a thin trickle of Chasers to keep the
      // experience (and repair drops) coming during the fight.
      {
        spawns: [
          { enemyTypeId: ENEMY_TYPE_IDS.WARDEN, count: 1 },
          {
            enemyTypeId: ENEMY_TYPE_IDS.CHASER,
            count: 4,
            delayMs: 7000,
            spawnCooldownMs: 5000
          }
        ],
        spawnCooldownMs: 1000
      }
    ],
  },
  {
    id: STAGE_IDS.STAGE_2,
    name: "Iron Drift",
    order: 2,
    waves: [
      {
        spawns: [
          { enemyTypeId: ENEMY_TYPE_IDS.CHASER, count: 6 },
          {
            enemyTypeId: ENEMY_TYPE_IDS.GUNNER,
            count: 1,
            delayMs: 1800,
            spawnCooldownMs: 1600,
          },
        ],
        spawnCooldownMs: 780,
      },
      {
        spawns: [
          { enemyTypeId: ENEMY_TYPE_IDS.CHASER, count: 8 },
          {
            enemyTypeId: ENEMY_TYPE_IDS.TANK,
            count: 1,
            delayMs: 1400,
            spawnCooldownMs: 1200,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.GUNNER,
            count: 2,
            delayMs: 2200,
            spawnCooldownMs: 1600,
          },
        ],
        spawnCooldownMs: 680,
      },
      {
        spawns: [
          { enemyTypeId: ENEMY_TYPE_IDS.CHASER, count: 10 },
          {
            enemyTypeId: ENEMY_TYPE_IDS.TANK,
            count: 2,
            delayMs: 1200,
            spawnCooldownMs: 1150,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.GUNNER,
            count: 2,
            delayMs: 2000,
            spawnCooldownMs: 1500,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.PULSAR,
            count: 1,
            delayMs: 3200,
            spawnCooldownMs: 2400
          }
        ],
        spawnCooldownMs: 580,
      },
      {
        spawns: [
          { enemyTypeId: ENEMY_TYPE_IDS.CHASER, count: 12 },
          {
            enemyTypeId: ENEMY_TYPE_IDS.TANK,
            count: 3,
            delayMs: 1000,
            spawnCooldownMs: 1050,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.GUNNER,
            count: 3,
            delayMs: 1800,
            spawnCooldownMs: 1400,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.PULSAR,
            count: 2,
            delayMs: 3000,
            spawnCooldownMs: 2400
          }
        ],
        spawnCooldownMs: 520,
      },
      // Boss wave: the Bastion sits in the middle; Chasers and a pair of
      // Tanks push the player around its rings.
      {
        spawns: [
          { enemyTypeId: ENEMY_TYPE_IDS.BASTION, count: 1 },
          {
            enemyTypeId: ENEMY_TYPE_IDS.CHASER,
            count: 6,
            delayMs: 8000,
            spawnCooldownMs: 5000
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.TANK,
            count: 2,
            delayMs: 16000,
            spawnCooldownMs: 14000
          }
        ],
        spawnCooldownMs: 1000
      }
    ],
  },
  {
    id: STAGE_IDS.STAGE_3,
    name: "Ember Run",
    order: 3,
    waves: [
      {
        spawns: [
          { enemyTypeId: ENEMY_TYPE_IDS.CHASER, count: 6 },
          {
            enemyTypeId: ENEMY_TYPE_IDS.GUNNER,
            count: 2,
            delayMs: 1600,
            spawnCooldownMs: 1500,
          },
        ],
        spawnCooldownMs: 760,
      },
      {
        spawns: [
          { enemyTypeId: ENEMY_TYPE_IDS.CHASER, count: 6 },
          {
            enemyTypeId: ENEMY_TYPE_IDS.RUSHER,
            count: 3,
            delayMs: 900,
            spawnCooldownMs: 420,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.GUNNER,
            count: 2,
            delayMs: 2000,
            spawnCooldownMs: 1500,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.PULSAR,
            count: 1,
            delayMs: 3200,
            spawnCooldownMs: 2400
          }
        ],
        spawnCooldownMs: 660,
      },
      {
        spawns: [
          { enemyTypeId: ENEMY_TYPE_IDS.CHASER, count: 7 },
          {
            enemyTypeId: ENEMY_TYPE_IDS.RUSHER,
            count: 5,
            delayMs: 700,
            spawnCooldownMs: 360,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.GUNNER,
            count: 3,
            delayMs: 1800,
            spawnCooldownMs: 1400,
          },
        ],
        spawnCooldownMs: 560,
      },
      {
        spawns: [
          { enemyTypeId: ENEMY_TYPE_IDS.CHASER, count: 8 },
          {
            enemyTypeId: ENEMY_TYPE_IDS.RUSHER,
            count: 7,
            delayMs: 600,
            spawnCooldownMs: 320,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.GUNNER,
            count: 4,
            delayMs: 1600,
            spawnCooldownMs: 1300,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.PULSAR,
            count: 2,
            delayMs: 2800,
            spawnCooldownMs: 2400
          }
        ],
        spawnCooldownMs: 500,
      },
      // Boss wave: Cinder needs room to lunge, so its escorts are few and
      // ranged: Gunners that punish standing still.
      {
        spawns: [
          { enemyTypeId: ENEMY_TYPE_IDS.CINDER, count: 1 },
          {
            enemyTypeId: ENEMY_TYPE_IDS.GUNNER,
            count: 4,
            delayMs: 10000,
            spawnCooldownMs: 9000
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.RUSHER,
            count: 6,
            delayMs: 14000,
            spawnCooldownMs: 6000
          }
        ],
        spawnCooldownMs: 1000
      }
    ],
  },
  {
    id: STAGE_IDS.STAGE_4,
    name: "Void Heart",
    order: 4,
    waves: [
      {
        spawns: [
          { enemyTypeId: ENEMY_TYPE_IDS.CHASER, count: 5 },
          {
            enemyTypeId: ENEMY_TYPE_IDS.RUSHER,
            count: 2,
            delayMs: 800,
            spawnCooldownMs: 360,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.GUNNER,
            count: 2,
            delayMs: 1800,
            spawnCooldownMs: 1500,
          },
        ],
        spawnCooldownMs: 720,
      },
      {
        spawns: [
          { enemyTypeId: ENEMY_TYPE_IDS.CHASER, count: 6 },
          {
            enemyTypeId: ENEMY_TYPE_IDS.RUSHER,
            count: 3,
            delayMs: 700,
            spawnCooldownMs: 340,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.TANK,
            count: 1,
            delayMs: 1600,
            spawnCooldownMs: 1100,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.GUNNER,
            count: 3,
            delayMs: 2000,
            spawnCooldownMs: 1400,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.PULSAR,
            count: 1,
            delayMs: 3000,
            spawnCooldownMs: 2400
          }
        ],
        spawnCooldownMs: 620,
      },
      {
        spawns: [
          { enemyTypeId: ENEMY_TYPE_IDS.CHASER, count: 7 },
          {
            enemyTypeId: ENEMY_TYPE_IDS.RUSHER,
            count: 4,
            delayMs: 600,
            spawnCooldownMs: 320,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.TANK,
            count: 2,
            delayMs: 1300,
            spawnCooldownMs: 1000,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.GUNNER,
            count: 4,
            delayMs: 1800,
            spawnCooldownMs: 1300,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.PULSAR,
            count: 2,
            delayMs: 2800,
            spawnCooldownMs: 2400
          }
        ],
        spawnCooldownMs: 540,
      },
      {
        spawns: [
          { enemyTypeId: ENEMY_TYPE_IDS.CHASER, count: 8 },
          {
            enemyTypeId: ENEMY_TYPE_IDS.RUSHER,
            count: 5,
            delayMs: 500,
            spawnCooldownMs: 300,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.TANK,
            count: 3,
            delayMs: 1100,
            spawnCooldownMs: 900,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.GUNNER,
            count: 5,
            delayMs: 1600,
            spawnCooldownMs: 1200,
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.PULSAR,
            count: 3,
            delayMs: 2600,
            spawnCooldownMs: 2400
          }
        ],
        spawnCooldownMs: 480,
      },
      // Final boss wave: the Void Heart holds the centre and pulls the
      // player in, while Chasers and Tanks close from the edges.
      {
        spawns: [
          { enemyTypeId: ENEMY_TYPE_IDS.VOID_HEART, count: 1 },
          {
            enemyTypeId: ENEMY_TYPE_IDS.CHASER,
            count: 8,
            delayMs: 9000,
            spawnCooldownMs: 4500
          },
          {
            enemyTypeId: ENEMY_TYPE_IDS.TANK,
            count: 3,
            delayMs: 18000,
            spawnCooldownMs: 12000
          }
        ],
        spawnCooldownMs: 1000
      }
    ],
  },
] as const satisfies readonly StageDefinition[];

export const DEFAULT_STAGE_ID = STAGE_IDS.STAGE_1;

export const FIRST_STAGE_ORDER = 1;

export function getStageDefinition(stageId: StageId): StageDefinition {
  const stageDefinition = STAGE_DEFINITIONS.find((stage) => stage.id === stageId);

  if (!stageDefinition) {
    throw new Error(`Missing stage definition for ${stageId}.`);
  }

  return stageDefinition;
}
