export const ENEMY_TYPE_IDS = {
  CHASER: "chaser",
  RUSHER: "rusher",
  TANK: "tank",
  GUNNER: "gunner",
  PULSAR: "pulsar",
  WARDEN: "warden",
  BASTION: "bastion",
  CINDER: "cinder",
  VOID_HEART: "voidheart"
} as const;

export type EnemyTypeId = (typeof ENEMY_TYPE_IDS)[keyof typeof ENEMY_TYPE_IDS];

export const SKILL_IDS = {
  RAPID_FIRE: "rapidFire",
  HEAVY_SHOT: "heavyShot",
  FLEET_FOOTED: "fleetFooted",
  MAGNET_CORE: "magnetCore",
  REINFORCED_HULL: "reinforcedHull",
  SPREAD_SHOT: "spreadShot",
  PIERCING_ROUNDS: "piercingRounds",
  REPEATER: "repeater",
  RICOCHET_ROUNDS: "ricochetRounds",
  ORBIT_DRONES: "orbitDrones",
  ARC_ROUNDS: "arcRounds"
} as const;

export type SkillId = (typeof SKILL_IDS)[keyof typeof SKILL_IDS];

export const SKILL_MAX_STACK_COUNT = 5;
