import { ENEMY_TYPE_IDS, type EnemyTypeId } from "./enemy-config";

export const VIEW = {
  distanceRatio: 0.92,
  follow: 0.28,
  verticalOffset: 0.32,
  near: 1,
  farRatio: 6,
  spawnDepth: 0.24,
  bank: 0.5,
  trackingRatio: 0.55,
  distantBrightness: 0.35,
  dashHeight: 0.12,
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
  hull: [0.32, 1.05, 0.28],
  canopy: [0.17, 0.38, 0.15],
  canopyPosition: [0, 0.12, 0.22],
  wing: [0.28, 0.72, 0.12],
  wingSweep: 0.88,
  wingPosition: [0.46, -0.28, 0],
  engine: [0.17, 0.49, 0.17],
  enginePosition: [0.36, -0.34, 0.07],
  exhaust: [0.12, 0.24, 0.1],
  exhaustPosition: [0.36, -0.78, 0.07],
  stripe: [0.07, 0.32, 0.04],
  stripePosition: [0.36, -0.34, 0.23]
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
  tilt: -0.68,
  yaw: -0.26,
  depth: 1.03,
  radius: 0.83,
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
