import { ENEMY_TYPE_IDS, type EnemyTypeId } from "./enemy-config";

export const VIEW = {
  bank: 0.5,
  distantBrightness: 0.35,
  dashRoll: Math.PI * 2,
  flash: 8,
  keyColor: 0xfff6e6,
  keyIntensity: 3.1,
  keyPosition: [-0.6, 0.8, 1],
  sky: 0xd8eaff,
  ground: 0x6c7ea0,
  fillIntensity: 1.7,
  shininess: 24
} as const;

// Model coordinates are in hull radii. The nose points along local +Y.
export const FIGHTER = {
  silver: 0xf0f6ff,
  steel: 0x536986,
  glass: 0x133851,
  armour: 0xa3b5c9,
  graphite: 0x162337,
  hull: [0.29, 1.24, 0.24],
  spine: [0.16, 0.69, 0.19],
  spinePosition: [0, -0.16, 0.13],
  nozzle: [0.129, 0.155, 0.22, 12],
  nozzlePosition: [0.36, -0.76, 0.07],
  turbine: [0.103, 0.104, 0.23, 12],
  blade: [0.16, 0.62, 0.042],
  bladePosition: [0.65, -0.36, 0.055],
  bladeSweep: 1.08,
  fin: [0.047, 0.33, 0.3],
  finPosition: [0.47, -0.55, 0.22],
  finCant: 0.49,
  finSweep: -0.63,
  tip: [0.04, 0.23, 0.048],
  tipPosition: [1.03, -0.65, 0.02],
  seam: [0.04, 0.32, 0.041],
  seamPosition: [0.77, -0.5, 0.09],
  ventSize: [0.19, 0.036, 0.028],
  ventCount: 5,
  ventStart: -0.54,
  ventGap: 0.065,
  ventHeight: 0.224,
  canopy: [0.16, 0.45, 0.18],
  canopyPosition: [0, 0.26, 0.22],
  wing: [0.32, 0.83, 0.12],
  wingSweep: 0.94,
  wingPosition: [0.45, -0.23, 0],
  engine: [0.22, 0.72, 0.19],
  enginePosition: [0.36, -0.19, 0.07],
  stripe: [0.039, 0.37, 0.032],
  stripePosition: [0.36, -0.14, 0.26]
} as const;

// Radial armour count, sweep, width and length distinguish each silhouette.
export const ARMOUR = {
  [ENEMY_TYPE_IDS.CHASER]: [3, 0, 0.34, 0.61],
  [ENEMY_TYPE_IDS.RUSHER]: [2, 0.48, 0.25, 0.95],
  [ENEMY_TYPE_IDS.TANK]: [6, 0, 0.37, 0.42],
  [ENEMY_TYPE_IDS.GUNNER]: [4, 0.26, 0.23, 0.68],
  [ENEMY_TYPE_IDS.PULSAR]: [8, 0.65, 0.17, 0.52],
  [ENEMY_TYPE_IDS.WARDEN]: [5, 0.28, 0.34, 0.57],
  [ENEMY_TYPE_IDS.BASTION]: [8, 0, 0.26, 0.45],
  [ENEMY_TYPE_IDS.CINDER]: [3, 0.63, 0.28, 0.84],
  [ENEMY_TYPE_IDS.VOID_HEART]: [12, 0.85, 0.16, 0.64]
} as const satisfies Record<EnemyTypeId, readonly [number, number, number, number]>;

export const DRONE = {
  graphite: 0x39405a,
  core: [0.68, 0.68, 0.34],
  lens: [0.31, 0.31, 0.19],
  lensHeight: 0.32,
  collar: 0.42,
  trim: 0.05,
  plateDistance: 0.7,
  plateThickness: 0.24,
  inlayScale: 0.42,
  inlayHeight: 0.19,
  bossCollar: 0.91,
  bossTrim: 0.028,
  bossHeight: 0.13
} as const;

export const STATION = {
  rotationSpeed: 0.024,
  segments: 96,
  hullSegments: 32,
  spine: 0x192331,
  plate: 0x101826,
  light: 0x426478,
  rail: 0.016,
  track: 0.003,
  panels: 64,
  panelSize: [0.082, 0.14, 0.095],
  towerSize: [0.067, 0.075, 0.22],
  towerCap: [0.07, 0.082, 0.006],
  towerHeight: 0.11,
  towerInterval: 4,
  beaconSize: [0.049, 0.007, 0.006],
  beaconHeight: 0.049,
  innerTrack: 0.89,
  outerTrack: 1.1,
  spokeInterval: 8,
  spokeSize: [0.032, 0.64, 0.044],
  spokeOffset: 0.36,
  hubRadius: 0.37,
  hubDepth: -0.18,
  hubTube: 0.065,
  tubeSegments: 8
} as const;
