import {
  SKILL_MAX_STACK_COUNT,
  SKILL_IDS,
  type SkillId
} from "../../../../shared/game-ids";

export { SKILL_IDS, SKILL_MAX_STACK_COUNT, type SkillId };

export const SKILL_CHOICE_COUNT = 3;
export const SKILL_STAR_COUNT = SKILL_MAX_STACK_COUNT;
export const MIN_FIRE_COOLDOWN_MULTIPLIER = 0.28;

/**
 * Every number a skill can change is a "stat" with an id. Gameplay systems
 * read stats by name (`modifiers.bulletDamageBonus`), and skills are lists of
 * `{ stat, perRank }` effects. A new kind of skill is one entry in
 * `SKILL_STAT_DEFINITIONS` plus the system that reads it: nothing else in the
 * skill plumbing has to learn about it.
 */
export const SKILL_STAT_IDS = {
  FIRE_COOLDOWN_MULTIPLIER: "fireCooldownMultiplier",
  BULLET_DAMAGE_BONUS: "bulletDamageBonus",
  MOVE_SPEED_MULTIPLIER: "moveSpeedMultiplier",
  EXPERIENCE_COLLECT_RADIUS_BONUS: "experienceCollectRadiusBonus",
  EXPERIENCE_ATTRACT_RADIUS_BONUS: "experienceAttractRadiusBonus",
  MAX_HEALTH_BONUS: "maxHealthBonus",
  PROJECTILE_COUNT_BONUS: "projectileCountBonus",
  BULLET_PIERCE_COUNT: "bulletPierceCount",
  BURST_COUNT_BONUS: "burstCountBonus",
  BULLET_RICOCHET_COUNT: "bulletRicochetCount",
  ORBITAL_COUNT: "orbitalCount",
  CHAIN_COUNT: "chainCount"
} as const;

export type SkillStatId = (typeof SKILL_STAT_IDS)[keyof typeof SKILL_STAT_IDS];

/** How a stat's per-rank change is written on a skill card. */
export const SKILL_STAT_FORMATS = {
  /** A fraction shown as a percentage: 0.12 reads "+12%". */
  PERCENT: "percent",
  /** A plain amount: 20 reads "+20". */
  FLAT: "flat"
} as const;

export type SkillStatFormat =
  (typeof SKILL_STAT_FORMATS)[keyof typeof SKILL_STAT_FORMATS];

export type SkillStatDefinition = {
  /** The stat's value with no skills learned. */
  baseValue: number;
  format: SkillStatFormat;
  /** What follows the number on a skill card, e.g. "damage". */
  label: string;
};

export const SKILL_STAT_DEFINITIONS = {
  [SKILL_STAT_IDS.FIRE_COOLDOWN_MULTIPLIER]: {
    baseValue: 1,
    format: SKILL_STAT_FORMATS.PERCENT,
    label: "cooldown"
  },
  [SKILL_STAT_IDS.BULLET_DAMAGE_BONUS]: {
    baseValue: 0,
    format: SKILL_STAT_FORMATS.FLAT,
    label: "damage"
  },
  [SKILL_STAT_IDS.MOVE_SPEED_MULTIPLIER]: {
    baseValue: 1,
    format: SKILL_STAT_FORMATS.PERCENT,
    label: "move speed"
  },
  [SKILL_STAT_IDS.EXPERIENCE_COLLECT_RADIUS_BONUS]: {
    baseValue: 0,
    format: SKILL_STAT_FORMATS.FLAT,
    label: "collect range"
  },
  [SKILL_STAT_IDS.EXPERIENCE_ATTRACT_RADIUS_BONUS]: {
    baseValue: 0,
    format: SKILL_STAT_FORMATS.FLAT,
    label: "pickup range"
  },
  [SKILL_STAT_IDS.MAX_HEALTH_BONUS]: {
    baseValue: 0,
    format: SKILL_STAT_FORMATS.FLAT,
    label: "max health"
  },
  /** Extra bullets per shot, fanned out around the aim direction. */
  [SKILL_STAT_IDS.PROJECTILE_COUNT_BONUS]: {
    baseValue: 0,
    format: SKILL_STAT_FORMATS.FLAT,
    label: "projectile"
  },
  /** How many enemies a bullet passes through before the one that stops it. */
  [SKILL_STAT_IDS.BULLET_PIERCE_COUNT]: {
    baseValue: 0,
    format: SKILL_STAT_FORMATS.FLAT,
    label: "pierce"
  },
  /** Extra bullets per shot, fired one after another down the aim line. */
  [SKILL_STAT_IDS.BURST_COUNT_BONUS]: {
    baseValue: 0,
    format: SKILL_STAT_FORMATS.FLAT,
    label: "bullet"
  },
  /** How many times a bullet can bounce to another nearby enemy. */
  [SKILL_STAT_IDS.BULLET_RICOCHET_COUNT]: {
    baseValue: 0,
    format: SKILL_STAT_FORMATS.FLAT,
    label: "ricochet"
  },
  /** Drones circling the ship. */
  [SKILL_STAT_IDS.ORBITAL_COUNT]: {
    baseValue: 0,
    format: SKILL_STAT_FORMATS.FLAT,
    label: "drone"
  },
  /** Enemies a bullet hit arcs on to. */
  [SKILL_STAT_IDS.CHAIN_COUNT]: {
    baseValue: 0,
    format: SKILL_STAT_FORMATS.FLAT,
    label: "arc"
  }
} as const satisfies Record<SkillStatId, SkillStatDefinition>;

/** One stat change, applied once per rank of the skill. */
export type SkillEffect = {
  stat: SkillStatId;
  perRank: number;
};

export type SkillDefinition = {
  id: SkillId;
  name: string;
  summary: string;
  detail: string;
  pickupMessage: string;
  /** The first effect is the headline shown on the skill card. */
  effects: readonly [SkillEffect, ...SkillEffect[]];
};

/** The current value of every stat, after all learned skills. */
export type SkillRuntimeModifiers = Record<SkillStatId, number>;

const createBaseModifiers = (): SkillRuntimeModifiers =>
  Object.fromEntries(
    Object.values(SKILL_STAT_IDS).map((statId) => [
      statId,
      SKILL_STAT_DEFINITIONS[statId].baseValue
    ])
  ) as SkillRuntimeModifiers;

export const DEFAULT_SKILL_MODIFIERS: SkillRuntimeModifiers =
  createBaseModifiers();

export const SKILL_DEFINITIONS = [
  {
    id: SKILL_IDS.RAPID_FIRE,
    name: "Rapid Fire",
    summary: "Weapon cooldown reduced.",
    detail: "Your cannon cycles faster.",
    pickupMessage: "Your weapon cycles faster. More shots means more pressure, but aim still matters.",
    effects: [{ stat: SKILL_STAT_IDS.FIRE_COOLDOWN_MULTIPLIER, perRank: -0.12 }]
  },
  {
    id: SKILL_IDS.HEAVY_SHOT,
    name: "Heavy Shot",
    summary: "Bullets deal more damage.",
    detail: "Each shot hits harder.",
    pickupMessage: "Each hit lands harder. Strong against tougher targets and crowded lanes.",
    effects: [{ stat: SKILL_STAT_IDS.BULLET_DAMAGE_BONUS, perRank: 1 }]
  },
  {
    id: SKILL_IDS.FLEET_FOOTED,
    name: "Fleet Footed",
    summary: "Movement speed increased.",
    detail: "Strafe through tighter gaps.",
    pickupMessage: "Your movement speed is up. Use the extra pace to keep escape routes open.",
    effects: [{ stat: SKILL_STAT_IDS.MOVE_SPEED_MULTIPLIER, perRank: 0.12 }]
  },
  {
    id: SKILL_IDS.MAGNET_CORE,
    name: "Magnet Core",
    summary: "XP pickup range expanded.",
    detail: "Orbs bend toward you sooner.",
    pickupMessage: "Experience orbs pull in from farther away. Safer collection means faster scaling.",
    effects: [
      { stat: SKILL_STAT_IDS.EXPERIENCE_ATTRACT_RADIUS_BONUS, perRank: 26 },
      { stat: SKILL_STAT_IDS.EXPERIENCE_COLLECT_RADIUS_BONUS, perRank: 8 }
    ]
  },
  {
    id: SKILL_IDS.REINFORCED_HULL,
    name: "Reinforced Hull",
    summary: "Maximum health increased.",
    detail: "Gain room for one more mistake.",
    pickupMessage: "Maximum health increased. It gives breathing room, not permission to stop dodging.",
    effects: [{ stat: SKILL_STAT_IDS.MAX_HEALTH_BONUS, perRank: 20 }]
  },
  {
    id: SKILL_IDS.SPREAD_SHOT,
    name: "Spread Shot",
    summary: "Fires an extra bullet.",
    detail: "Each shot fans out wider.",
    pickupMessage: "Every shot now fires one more bullet in a fan. Get close to land them all on one target.",
    effects: [{ stat: SKILL_STAT_IDS.PROJECTILE_COUNT_BONUS, perRank: 1 }]
  },
  {
    id: SKILL_IDS.PIERCING_ROUNDS,
    name: "Piercing Rounds",
    summary: "Bullets pass through enemies.",
    detail: "One shot, several targets.",
    pickupMessage: "Bullets now punch through one more enemy before stopping. Line targets up to hit them all.",
    effects: [{ stat: SKILL_STAT_IDS.BULLET_PIERCE_COUNT, perRank: 1 }]
  },
  {
    id: SKILL_IDS.REPEATER,
    name: "Repeater",
    summary: "Fires an extra bullet in a line.",
    detail: "Each shot becomes a longer burst.",
    pickupMessage: "Every shot now sends one more bullet down the same line, right behind the last. All of them land on whatever you aim at.",
    effects: [{ stat: SKILL_STAT_IDS.BURST_COUNT_BONUS, perRank: 1 }]
  },
  {
    id: SKILL_IDS.RICOCHET_ROUNDS,
    name: "Ricochet Rounds",
    summary: "Bullets bounce to a nearby enemy.",
    detail: "Hits jump through tight groups.",
    pickupMessage: "Bullets now bounce to one more nearby enemy after a hit. Targets that stand too far apart are out of reach.",
    effects: [{ stat: SKILL_STAT_IDS.BULLET_RICOCHET_COUNT, perRank: 1 }]
  },
  {
    id: SKILL_IDS.ORBIT_DRONES,
    name: "Orbit Drones",
    summary: "A drone circles your ship.",
    detail: "It shreds whatever gets close.",
    pickupMessage: "A drone now circles your ship and damages enemies it touches. It does not stop bullets.",
    effects: [{ stat: SKILL_STAT_IDS.ORBITAL_COUNT, perRank: 1 }]
  },
  {
    id: SKILL_IDS.ARC_ROUNDS,
    name: "Arc Rounds",
    summary: "Hits arc to a nearby enemy.",
    detail: "Lightning leaps between targets.",
    pickupMessage: "Each bullet hit now arcs on to one more nearby enemy. Strongest against tight groups.",
    effects: [{ stat: SKILL_STAT_IDS.CHAIN_COUNT, perRank: 1 }]
  }
] as const satisfies readonly SkillDefinition[];

export const SKILL_DEFINITION_BY_ID = Object.fromEntries(
  SKILL_DEFINITIONS.map((skill): [SkillId, SkillDefinition] => [skill.id, skill])
) as Record<SkillId, SkillDefinition>;

export type SkillStackState = {
  skillId: SkillId;
  stackCount: number;
};

export function isSkillId(skillId: string): skillId is SkillId {
  return Object.hasOwn(SKILL_DEFINITION_BY_ID, skillId);
}

/**
 * Folds every learned skill into one set of stat values. Pass `target` to
 * refill an existing object in place: systems hold on to the modifiers object,
 * so it must stay the same object when a skill is learned.
 */
export function getSkillRuntimeModifiers(
  skillStacks: readonly SkillStackState[],
  target: SkillRuntimeModifiers = createBaseModifiers()
): SkillRuntimeModifiers {
  for (const statId of Object.values(SKILL_STAT_IDS)) {
    target[statId] = SKILL_STAT_DEFINITIONS[statId].baseValue;
  }

  for (const skillStack of skillStacks) {
    const skill = SKILL_DEFINITION_BY_ID[skillStack.skillId];

    for (const effect of skill.effects) {
      target[effect.stat] += effect.perRank * skillStack.stackCount;
    }
  }

  return target;
}
