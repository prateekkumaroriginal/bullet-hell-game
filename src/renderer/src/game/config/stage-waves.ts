import { ENEMY_TYPE_IDS } from "./enemy-config";
import { type WaveDefinition } from "./wave-config";

/**
 * The waves of every level, stage by stage. A stage's last level ends with its
 * boss. `stage-config.ts` turns these into levels.
 *
 * Each level is a fresh run, so its first waves must be beatable without any
 * skills, and its XP sets how many skills the player gets before it ends.
 */
type LevelWaves = readonly (readonly WaveDefinition[])[];

const { CHASER, RUSHER, TANK, GUNNER, PULSAR, WARDEN, BASTION, CINDER, VOID_HEART } =
  ENEMY_TYPE_IDS;

/** Outer Rim: Chasers, then Rushers. Nothing shoots before the Warden. */
export const OUTER_RIM_LEVELS: LevelWaves = [
  // Chasers on their own.
  [
    {
      spawnCooldownMs: 900,
      spawns: [{ enemyTypeId: CHASER, count: 4 }]
    },
    {
      spawnCooldownMs: 850,
      spawns: [{ enemyTypeId: CHASER, count: 6 }]
    },
    {
      spawnCooldownMs: 780,
      spawns: [{ enemyTypeId: CHASER, count: 8 }]
    },
    {
      spawnCooldownMs: 700,
      spawns: [{ enemyTypeId: CHASER, count: 10 }]
    }
  ],
  // Rushers arrive.
  [
    {
      spawnCooldownMs: 850,
      spawns: [
        { enemyTypeId: CHASER, count: 4 },
        { enemyTypeId: RUSHER, count: 2, delayMs: 1200, spawnCooldownMs: 700 }
      ]
    },
    {
      spawnCooldownMs: 800,
      spawns: [
        { enemyTypeId: CHASER, count: 5 },
        { enemyTypeId: RUSHER, count: 4, delayMs: 1000, spawnCooldownMs: 600 }
      ]
    },
    {
      spawnCooldownMs: 520,
      spawns: [{ enemyTypeId: RUSHER, count: 8 }]
    },
    {
      spawnCooldownMs: 700,
      spawns: [
        { enemyTypeId: CHASER, count: 8 },
        { enemyTypeId: RUSHER, count: 6, delayMs: 900, spawnCooldownMs: 450 }
      ]
    }
  ],
  // Boss: the Warden, alone in its wave like every boss.
  [
    {
      spawnCooldownMs: 900,
      spawns: [{ enemyTypeId: CHASER, count: 4 }]
    },
    {
      spawnCooldownMs: 800,
      spawns: [
        { enemyTypeId: CHASER, count: 6 },
        { enemyTypeId: RUSHER, count: 2, delayMs: 1200, spawnCooldownMs: 600 }
      ]
    },
    {
      spawnCooldownMs: 700,
      spawns: [
        { enemyTypeId: CHASER, count: 8 },
        { enemyTypeId: RUSHER, count: 4, delayMs: 1000, spawnCooldownMs: 500 }
      ]
    },
    {
      spawnCooldownMs: 1000,
      spawns: [{ enemyTypeId: WARDEN, count: 1 }]
    }
  ]
];

/** Iron Drift: Tanks, then the first enemy that shoots. */
export const IRON_DRIFT_LEVELS: LevelWaves = [
  // Tanks arrive.
  [
    {
      spawnCooldownMs: 800,
      spawns: [
        { enemyTypeId: CHASER, count: 5 },
        { enemyTypeId: TANK, count: 1, delayMs: 1200, spawnCooldownMs: 1200 }
      ]
    },
    {
      spawnCooldownMs: 740,
      spawns: [
        { enemyTypeId: CHASER, count: 6 },
        { enemyTypeId: TANK, count: 2, delayMs: 1200, spawnCooldownMs: 1400 }
      ]
    },
    {
      spawnCooldownMs: 680,
      spawns: [
        { enemyTypeId: CHASER, count: 7 },
        { enemyTypeId: TANK, count: 3, delayMs: 1100, spawnCooldownMs: 1300 }
      ]
    },
    {
      spawnCooldownMs: 620,
      spawns: [
        { enemyTypeId: CHASER, count: 8 },
        { enemyTypeId: TANK, count: 4, delayMs: 1000, spawnCooldownMs: 1200 }
      ]
    }
  ],
  // Slow Tanks and fast Rushers together.
  [
    {
      spawnCooldownMs: 780,
      spawns: [
        { enemyTypeId: CHASER, count: 5 },
        { enemyTypeId: RUSHER, count: 3, delayMs: 900, spawnCooldownMs: 500 }
      ]
    },
    {
      spawnCooldownMs: 720,
      spawns: [
        { enemyTypeId: CHASER, count: 4 },
        { enemyTypeId: RUSHER, count: 4, delayMs: 800, spawnCooldownMs: 460 },
        { enemyTypeId: TANK, count: 1, delayMs: 1400, spawnCooldownMs: 1200 }
      ]
    },
    {
      spawnCooldownMs: 660,
      spawns: [
        { enemyTypeId: CHASER, count: 5 },
        { enemyTypeId: RUSHER, count: 6, delayMs: 700, spawnCooldownMs: 420 },
        { enemyTypeId: TANK, count: 2, delayMs: 1300, spawnCooldownMs: 1200 }
      ]
    },
    {
      spawnCooldownMs: 600,
      spawns: [
        { enemyTypeId: CHASER, count: 6 },
        { enemyTypeId: RUSHER, count: 8, delayMs: 600, spawnCooldownMs: 380 },
        { enemyTypeId: TANK, count: 3, delayMs: 1200, spawnCooldownMs: 1100 }
      ]
    }
  ],
  // Gunners arrive.
  [
    {
      spawnCooldownMs: 800,
      spawns: [
        { enemyTypeId: CHASER, count: 5 },
        { enemyTypeId: GUNNER, count: 1, delayMs: 1600, spawnCooldownMs: 1500 }
      ]
    },
    {
      spawnCooldownMs: 740,
      spawns: [
        { enemyTypeId: CHASER, count: 6 },
        { enemyTypeId: GUNNER, count: 2, delayMs: 1600, spawnCooldownMs: 1500 }
      ]
    },
    {
      spawnCooldownMs: 680,
      spawns: [
        { enemyTypeId: CHASER, count: 6 },
        { enemyTypeId: RUSHER, count: 3, delayMs: 900, spawnCooldownMs: 460 },
        { enemyTypeId: GUNNER, count: 3, delayMs: 1800, spawnCooldownMs: 1500 }
      ]
    },
    {
      spawnCooldownMs: 620,
      spawns: [
        { enemyTypeId: CHASER, count: 7 },
        { enemyTypeId: TANK, count: 2, delayMs: 1200, spawnCooldownMs: 1200 },
        { enemyTypeId: GUNNER, count: 4, delayMs: 1800, spawnCooldownMs: 1400 }
      ]
    }
  ],
  // Boss: the Bastion.
  [
    {
      spawnCooldownMs: 780,
      spawns: [{ enemyTypeId: CHASER, count: 6 }]
    },
    {
      spawnCooldownMs: 680,
      spawns: [
        { enemyTypeId: CHASER, count: 8 },
        { enemyTypeId: TANK, count: 1, delayMs: 1400, spawnCooldownMs: 1200 }
      ]
    },
    {
      spawnCooldownMs: 580,
      spawns: [
        { enemyTypeId: CHASER, count: 9 },
        { enemyTypeId: TANK, count: 2, delayMs: 1200, spawnCooldownMs: 1150 },
        { enemyTypeId: GUNNER, count: 1, delayMs: 2000, spawnCooldownMs: 1500 }
      ]
    },
    {
      spawnCooldownMs: 520,
      spawns: [
        { enemyTypeId: CHASER, count: 10 },
        { enemyTypeId: TANK, count: 3, delayMs: 1000, spawnCooldownMs: 1050 },
        { enemyTypeId: GUNNER, count: 2, delayMs: 2000, spawnCooldownMs: 1500 }
      ]
    },
    {
      spawnCooldownMs: 1000,
      spawns: [{ enemyTypeId: BASTION, count: 1 }]
    }
  ]
];

/** Ember Run: Pulsars, then speed. */
export const EMBER_RUN_LEVELS: LevelWaves = [
  // Pulsars arrive.
  [
    {
      spawnCooldownMs: 780,
      spawns: [
        { enemyTypeId: CHASER, count: 6 },
        { enemyTypeId: PULSAR, count: 1, delayMs: 1800, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 720,
      spawns: [
        { enemyTypeId: CHASER, count: 6 },
        { enemyTypeId: RUSHER, count: 2, delayMs: 900, spawnCooldownMs: 460 },
        { enemyTypeId: PULSAR, count: 1, delayMs: 1800, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 640,
      spawns: [
        { enemyTypeId: CHASER, count: 7 },
        { enemyTypeId: GUNNER, count: 1, delayMs: 1600, spawnCooldownMs: 1500 },
        { enemyTypeId: PULSAR, count: 2, delayMs: 2200, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 580,
      spawns: [
        { enemyTypeId: CHASER, count: 8 },
        { enemyTypeId: GUNNER, count: 2, delayMs: 1600, spawnCooldownMs: 1400 },
        { enemyTypeId: PULSAR, count: 2, delayMs: 2200, spawnCooldownMs: 2400 }
      ]
    }
  ],
  // Rushers push the player through the Pulsars' rings.
  [
    {
      spawnCooldownMs: 740,
      spawns: [
        { enemyTypeId: CHASER, count: 4 },
        { enemyTypeId: RUSHER, count: 4, delayMs: 800, spawnCooldownMs: 420 }
      ]
    },
    {
      spawnCooldownMs: 700,
      spawns: [
        { enemyTypeId: CHASER, count: 3 },
        { enemyTypeId: RUSHER, count: 6, delayMs: 700, spawnCooldownMs: 400 },
        { enemyTypeId: PULSAR, count: 1, delayMs: 1800, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 640,
      spawns: [
        { enemyTypeId: CHASER, count: 4 },
        { enemyTypeId: RUSHER, count: 8, delayMs: 600, spawnCooldownMs: 360 },
        { enemyTypeId: PULSAR, count: 2, delayMs: 1800, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 580,
      spawns: [
        { enemyTypeId: CHASER, count: 5 },
        { enemyTypeId: RUSHER, count: 10, delayMs: 600, spawnCooldownMs: 330 },
        { enemyTypeId: PULSAR, count: 3, delayMs: 1800, spawnCooldownMs: 2400 }
      ]
    }
  ],
  // Gunners aim while Pulsars fill the arena.
  [
    {
      spawnCooldownMs: 760,
      spawns: [
        { enemyTypeId: CHASER, count: 5 },
        { enemyTypeId: GUNNER, count: 2, delayMs: 1600, spawnCooldownMs: 1500 }
      ]
    },
    {
      spawnCooldownMs: 700,
      spawns: [
        { enemyTypeId: CHASER, count: 4 },
        { enemyTypeId: GUNNER, count: 3, delayMs: 1400, spawnCooldownMs: 1400 },
        { enemyTypeId: PULSAR, count: 1, delayMs: 2400, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 620,
      spawns: [
        { enemyTypeId: CHASER, count: 6 },
        { enemyTypeId: GUNNER, count: 4, delayMs: 1400, spawnCooldownMs: 1300 },
        { enemyTypeId: PULSAR, count: 1, delayMs: 2400, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 560,
      spawns: [
        { enemyTypeId: CHASER, count: 6 },
        { enemyTypeId: GUNNER, count: 4, delayMs: 1400, spawnCooldownMs: 1300 },
        { enemyTypeId: PULSAR, count: 3, delayMs: 2200, spawnCooldownMs: 2400 }
      ]
    }
  ],
  // Rusher swarms.
  [
    {
      spawnCooldownMs: 420,
      spawns: [{ enemyTypeId: RUSHER, count: 8 }]
    },
    {
      spawnCooldownMs: 600,
      spawns: [
        { enemyTypeId: RUSHER, count: 12, spawnCooldownMs: 360 },
        { enemyTypeId: CHASER, count: 4, delayMs: 1500, spawnCooldownMs: 700 }
      ]
    },
    {
      spawnCooldownMs: 600,
      spawns: [
        { enemyTypeId: RUSHER, count: 14, spawnCooldownMs: 330 },
        { enemyTypeId: TANK, count: 2, delayMs: 1600, spawnCooldownMs: 1400 }
      ]
    },
    {
      spawnCooldownMs: 600,
      spawns: [
        { enemyTypeId: RUSHER, count: 18, spawnCooldownMs: 300 },
        { enemyTypeId: CHASER, count: 6, delayMs: 1200, spawnCooldownMs: 600 },
        { enemyTypeId: GUNNER, count: 2, delayMs: 2000, spawnCooldownMs: 1500 }
      ]
    }
  ],
  // Boss: Cinder.
  [
    {
      spawnCooldownMs: 760,
      spawns: [{ enemyTypeId: CHASER, count: 6 }]
    },
    {
      spawnCooldownMs: 660,
      spawns: [
        { enemyTypeId: CHASER, count: 6 },
        { enemyTypeId: RUSHER, count: 3, delayMs: 900, spawnCooldownMs: 420 },
        { enemyTypeId: GUNNER, count: 2, delayMs: 2000, spawnCooldownMs: 1500 }
      ]
    },
    {
      spawnCooldownMs: 560,
      spawns: [
        { enemyTypeId: CHASER, count: 7 },
        { enemyTypeId: RUSHER, count: 5, delayMs: 700, spawnCooldownMs: 360 },
        { enemyTypeId: GUNNER, count: 3, delayMs: 1800, spawnCooldownMs: 1400 },
        { enemyTypeId: PULSAR, count: 1, delayMs: 3200, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 500,
      spawns: [
        { enemyTypeId: CHASER, count: 8 },
        { enemyTypeId: RUSHER, count: 7, delayMs: 600, spawnCooldownMs: 320 },
        { enemyTypeId: GUNNER, count: 4, delayMs: 1600, spawnCooldownMs: 1300 },
        { enemyTypeId: PULSAR, count: 2, delayMs: 2800, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 1000,
      spawns: [{ enemyTypeId: CINDER, count: 1 }]
    }
  ]
];

/** Void Heart: no new enemies, every combination of the old ones. */
export const VOID_HEART_LEVELS: LevelWaves = [
  // A light mix of everything.
  [
    {
      spawnCooldownMs: 760,
      spawns: [
        { enemyTypeId: CHASER, count: 5 },
        { enemyTypeId: RUSHER, count: 3, delayMs: 900, spawnCooldownMs: 420 }
      ]
    },
    {
      spawnCooldownMs: 720,
      spawns: [
        { enemyTypeId: CHASER, count: 5 },
        { enemyTypeId: RUSHER, count: 3, delayMs: 900, spawnCooldownMs: 420 },
        { enemyTypeId: TANK, count: 1, delayMs: 1400, spawnCooldownMs: 1200 }
      ]
    },
    {
      spawnCooldownMs: 660,
      spawns: [
        { enemyTypeId: CHASER, count: 5 },
        { enemyTypeId: RUSHER, count: 4, delayMs: 800, spawnCooldownMs: 380 },
        { enemyTypeId: TANK, count: 1, delayMs: 1400, spawnCooldownMs: 1200 },
        { enemyTypeId: GUNNER, count: 2, delayMs: 1800, spawnCooldownMs: 1500 }
      ]
    },
    {
      spawnCooldownMs: 600,
      spawns: [
        { enemyTypeId: CHASER, count: 6 },
        { enemyTypeId: RUSHER, count: 4, delayMs: 700, spawnCooldownMs: 360 },
        { enemyTypeId: TANK, count: 1, delayMs: 1400, spawnCooldownMs: 1200 },
        { enemyTypeId: GUNNER, count: 2, delayMs: 1800, spawnCooldownMs: 1400 },
        { enemyTypeId: PULSAR, count: 1, delayMs: 2800, spawnCooldownMs: 2400 }
      ]
    }
  ],
  // Tanks block the way out of the Pulsars' rings.
  [
    {
      spawnCooldownMs: 740,
      spawns: [
        { enemyTypeId: CHASER, count: 5 },
        { enemyTypeId: TANK, count: 2, delayMs: 1200, spawnCooldownMs: 1200 }
      ]
    },
    {
      spawnCooldownMs: 680,
      spawns: [
        { enemyTypeId: CHASER, count: 5 },
        { enemyTypeId: TANK, count: 2, delayMs: 1200, spawnCooldownMs: 1200 },
        { enemyTypeId: PULSAR, count: 1, delayMs: 2000, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 620,
      spawns: [
        { enemyTypeId: CHASER, count: 6 },
        { enemyTypeId: TANK, count: 3, delayMs: 1100, spawnCooldownMs: 1100 },
        { enemyTypeId: PULSAR, count: 2, delayMs: 2000, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 560,
      spawns: [
        { enemyTypeId: CHASER, count: 7 },
        { enemyTypeId: TANK, count: 4, delayMs: 1000, spawnCooldownMs: 1000 },
        { enemyTypeId: PULSAR, count: 3, delayMs: 2000, spawnCooldownMs: 2400 }
      ]
    }
  ],
  // Rusher swarms under aimed fire.
  [
    {
      spawnCooldownMs: 600,
      spawns: [
        { enemyTypeId: RUSHER, count: 8, spawnCooldownMs: 380 },
        { enemyTypeId: GUNNER, count: 1, delayMs: 1600, spawnCooldownMs: 1500 }
      ]
    },
    {
      spawnCooldownMs: 600,
      spawns: [
        { enemyTypeId: RUSHER, count: 10, spawnCooldownMs: 350 },
        { enemyTypeId: GUNNER, count: 3, delayMs: 1400, spawnCooldownMs: 1400 }
      ]
    },
    {
      spawnCooldownMs: 600,
      spawns: [
        { enemyTypeId: RUSHER, count: 12, spawnCooldownMs: 320 },
        { enemyTypeId: CHASER, count: 4, delayMs: 1200, spawnCooldownMs: 700 },
        { enemyTypeId: GUNNER, count: 4, delayMs: 1400, spawnCooldownMs: 1300 }
      ]
    },
    {
      spawnCooldownMs: 560,
      spawns: [
        { enemyTypeId: RUSHER, count: 16, spawnCooldownMs: 290 },
        { enemyTypeId: CHASER, count: 4, delayMs: 1000, spawnCooldownMs: 600 },
        { enemyTypeId: GUNNER, count: 5, delayMs: 1400, spawnCooldownMs: 1200 }
      ]
    }
  ],
  // Tanks, Gunners and Pulsars at once.
  [
    {
      spawnCooldownMs: 720,
      spawns: [
        { enemyTypeId: CHASER, count: 6 },
        { enemyTypeId: TANK, count: 1, delayMs: 1400, spawnCooldownMs: 1200 },
        { enemyTypeId: GUNNER, count: 2, delayMs: 1800, spawnCooldownMs: 1500 }
      ]
    },
    {
      spawnCooldownMs: 660,
      spawns: [
        { enemyTypeId: CHASER, count: 6 },
        { enemyTypeId: TANK, count: 2, delayMs: 1300, spawnCooldownMs: 1100 },
        { enemyTypeId: GUNNER, count: 3, delayMs: 1800, spawnCooldownMs: 1400 }
      ]
    },
    {
      spawnCooldownMs: 600,
      spawns: [
        { enemyTypeId: CHASER, count: 7 },
        { enemyTypeId: TANK, count: 2, delayMs: 1300, spawnCooldownMs: 1100 },
        { enemyTypeId: GUNNER, count: 2, delayMs: 1800, spawnCooldownMs: 1400 },
        { enemyTypeId: PULSAR, count: 2, delayMs: 2600, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 540,
      spawns: [
        { enemyTypeId: CHASER, count: 8 },
        { enemyTypeId: RUSHER, count: 4, delayMs: 700, spawnCooldownMs: 340 },
        { enemyTypeId: TANK, count: 3, delayMs: 1200, spawnCooldownMs: 1000 },
        { enemyTypeId: GUNNER, count: 3, delayMs: 1800, spawnCooldownMs: 1300 },
        { enemyTypeId: PULSAR, count: 2, delayMs: 2600, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 500,
      spawns: [
        { enemyTypeId: CHASER, count: 8 },
        { enemyTypeId: TANK, count: 4, delayMs: 1100, spawnCooldownMs: 950 },
        { enemyTypeId: GUNNER, count: 4, delayMs: 1600, spawnCooldownMs: 1200 },
        { enemyTypeId: PULSAR, count: 3, delayMs: 2400, spawnCooldownMs: 2400 }
      ]
    }
  ],
  // Everything, dense.
  [
    {
      spawnCooldownMs: 700,
      spawns: [
        { enemyTypeId: CHASER, count: 5 },
        { enemyTypeId: RUSHER, count: 3, delayMs: 800, spawnCooldownMs: 360 },
        { enemyTypeId: GUNNER, count: 2, delayMs: 1800, spawnCooldownMs: 1500 }
      ]
    },
    {
      spawnCooldownMs: 620,
      spawns: [
        { enemyTypeId: CHASER, count: 6 },
        { enemyTypeId: RUSHER, count: 4, delayMs: 700, spawnCooldownMs: 340 },
        { enemyTypeId: TANK, count: 1, delayMs: 1500, spawnCooldownMs: 1100 },
        { enemyTypeId: GUNNER, count: 3, delayMs: 1900, spawnCooldownMs: 1400 },
        { enemyTypeId: PULSAR, count: 1, delayMs: 2800, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 540,
      spawns: [
        { enemyTypeId: CHASER, count: 7 },
        { enemyTypeId: RUSHER, count: 5, delayMs: 600, spawnCooldownMs: 320 },
        { enemyTypeId: TANK, count: 2, delayMs: 1300, spawnCooldownMs: 1000 },
        { enemyTypeId: GUNNER, count: 4, delayMs: 1700, spawnCooldownMs: 1300 },
        { enemyTypeId: PULSAR, count: 2, delayMs: 2700, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 480,
      spawns: [
        { enemyTypeId: CHASER, count: 8 },
        { enemyTypeId: RUSHER, count: 6, delayMs: 500, spawnCooldownMs: 300 },
        { enemyTypeId: TANK, count: 3, delayMs: 1100, spawnCooldownMs: 900 },
        { enemyTypeId: GUNNER, count: 4, delayMs: 1600, spawnCooldownMs: 1200 },
        { enemyTypeId: PULSAR, count: 3, delayMs: 2600, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 460,
      spawns: [
        { enemyTypeId: CHASER, count: 9 },
        { enemyTypeId: RUSHER, count: 8, delayMs: 500, spawnCooldownMs: 280 },
        { enemyTypeId: TANK, count: 3, delayMs: 1000, spawnCooldownMs: 900 },
        { enemyTypeId: GUNNER, count: 5, delayMs: 1500, spawnCooldownMs: 1150 },
        { enemyTypeId: PULSAR, count: 3, delayMs: 2500, spawnCooldownMs: 2400 }
      ]
    }
  ],
  // Final boss: the Void Heart.
  [
    {
      spawnCooldownMs: 720,
      spawns: [
        { enemyTypeId: CHASER, count: 5 },
        { enemyTypeId: RUSHER, count: 2, delayMs: 800, spawnCooldownMs: 360 },
        { enemyTypeId: GUNNER, count: 2, delayMs: 1800, spawnCooldownMs: 1500 }
      ]
    },
    {
      spawnCooldownMs: 620,
      spawns: [
        { enemyTypeId: CHASER, count: 6 },
        { enemyTypeId: RUSHER, count: 3, delayMs: 700, spawnCooldownMs: 340 },
        { enemyTypeId: TANK, count: 1, delayMs: 1600, spawnCooldownMs: 1100 },
        { enemyTypeId: GUNNER, count: 3, delayMs: 2000, spawnCooldownMs: 1400 },
        { enemyTypeId: PULSAR, count: 1, delayMs: 3000, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 540,
      spawns: [
        { enemyTypeId: CHASER, count: 7 },
        { enemyTypeId: RUSHER, count: 4, delayMs: 600, spawnCooldownMs: 320 },
        { enemyTypeId: TANK, count: 2, delayMs: 1300, spawnCooldownMs: 1000 },
        { enemyTypeId: GUNNER, count: 4, delayMs: 1800, spawnCooldownMs: 1300 },
        { enemyTypeId: PULSAR, count: 2, delayMs: 2800, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 480,
      spawns: [
        { enemyTypeId: CHASER, count: 8 },
        { enemyTypeId: RUSHER, count: 5, delayMs: 500, spawnCooldownMs: 300 },
        { enemyTypeId: TANK, count: 3, delayMs: 1100, spawnCooldownMs: 900 },
        { enemyTypeId: GUNNER, count: 5, delayMs: 1600, spawnCooldownMs: 1200 },
        { enemyTypeId: PULSAR, count: 3, delayMs: 2600, spawnCooldownMs: 2400 }
      ]
    },
    {
      spawnCooldownMs: 1000,
      spawns: [{ enemyTypeId: VOID_HEART, count: 1 }]
    }
  ]
];
