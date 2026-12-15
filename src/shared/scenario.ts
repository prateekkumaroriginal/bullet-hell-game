import { z } from "zod";
import { ENEMY_TYPE_IDS, SKILL_IDS, SKILL_MAX_STACK_COUNT } from "./game-ids.ts";

const MAX_ROWS = 128;
const MAX_COUNT = 1000;
const MAX_VALUE = 100000;
const MAX_TIME_MS = 3600000;
const MAX_NAME = 80;
const MAX_BULLET_SCALE = 10;
const MAX_LEVEL = 1000;
const MAX_FILENAME = 64;
export const MAX_SCENARIO_BYTES = 256 * 1024;
export const scenarioId = z.string().max(MAX_FILENAME).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const amount = z.int().min(0).max(MAX_VALUE);
const speed = z.number().min(0).max(MAX_VALUE);
const ms = z.int().min(0).max(MAX_TIME_MS);
const timing = {
  count: z.int().positive().max(MAX_COUNT).optional(),
  startTimeMs: ms.optional(),
  intervalMs: ms.optional()
};
export const playerFields = z.strictObject({
  hp: amount.positive(),
  maxHp: amount.positive(),
  speed,
  damage: amount,
  bulletSpeed: speed,
  bulletScale: z.number().positive().max(MAX_BULLET_SCALE),
  bulletCooldownMs: ms,
  hitInvulnerabilityMs: ms,
  dashDistance: speed,
  dashDurationMs: ms.positive(),
  dashCooldownMs: ms,
  dashInvulnerabilityMs: ms,
  level: z.int().positive().max(MAX_LEVEL),
  xp: amount,
  invincible: z.boolean()
}).partial();
export const enemyFields = z.strictObject({
  hp: amount.positive(),
  speed,
  contactDamage: amount,
  bulletDamage: amount,
  bulletSpeed: speed,
  attackCooldownMs: ms,
  firstVolleyDelayMs: ms,
  firstVolleyJitterMs: ms,
  windupMs: ms,
  healthDropChance: z.number().min(0).max(1),
  experienceOrbCount: z.int().min(0).max(MAX_COUNT),
  experienceValuePerOrb: amount
}).partial();
export const pickupFields = z.strictObject({
  heal: amount,
  lifetimeMs: ms.positive(),
  repairCollectRadius: speed,
  repairAttractRadius: speed,
  repairAttractSpeed: speed,
  xpValue: amount,
  xpCollectRadius: speed,
  xpAttractRadius: speed,
  xpAttractSpeed: speed
}).partial();
export const pickupTypes = ["repair", "xp"] as const;
export const scenarioSchema = z.strictObject({
  $schema: z.string().optional(),
  name: z.string().trim().min(1).max(MAX_NAME),
  player: playerFields.optional(),
  skills: z.partialRecord(z.enum(SKILL_IDS), z.int().min(0).max(SKILL_MAX_STACK_COUNT)).optional(),
  enemies: z.array(enemyFields.extend({ type: z.enum(ENEMY_TYPE_IDS), ...timing })).max(MAX_ROWS).optional(),
  pickups: z.array(z.strictObject({ type: z.enum(pickupTypes), ...timing })).max(MAX_ROWS).optional(),
  pickupSettings: pickupFields.optional()
});
export type Scenario = z.infer<typeof scenarioSchema>;
export type EnemyRow = NonNullable<Scenario["enemies"]>[number];
export type PickupRow = NonNullable<Scenario["pickups"]>[number];

export interface ScenarioFiles {
  list(): Promise<string[]>;
  load(id: string): Promise<Scenario>;
  save(id: string, data: Scenario, replace: boolean): Promise<void>;
  remove(id: string): Promise<void>;
  launchId?: string;
}
