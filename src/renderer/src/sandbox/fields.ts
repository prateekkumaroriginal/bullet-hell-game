import * as player from "@/game/config/player-config";
import * as bullet from "@/game/config/bullet-config";
import * as xp from "@/game/config/experience-config";
import * as repair from "@/game/config/health-pickup-config";
import { ENEMY_BULLET_DAMAGE } from "@/game/config/enemy-bullet-config";
import { ENEMY_DEFINITIONS, type EnemyDefinition } from "@/game/config/enemy-config";
import type { EnemyRow, Scenario } from "../../../shared/scenario";

export type Fields = Record<string, number | string>;
export const timing = { count: 1, startTimeMs: 0, intervalMs: 0 };
export const playerDefaults = {
  hp: "Full",
  maxHp: player.PLAYER_MAX_HEALTH,
  speed: player.PLAYER_MOVE_SPEED,
  hitInvulnerabilityMs: player.PLAYER_DAMAGE_INVULNERABILITY_MS,
  level: xp.PLAYER_STARTING_LEVEL,
  xp: xp.PLAYER_STARTING_EXPERIENCE,
  damage: bullet.BULLET_DEFAULT_DAMAGE,
  bulletSpeed: bullet.BULLET_SPEED,
  bulletScale: 1,
  bulletCooldownMs: bullet.BULLET_FIRE_COOLDOWN_MS,
  dashDistance: player.PLAYER_DASH.DISTANCE,
  dashDurationMs: player.PLAYER_DASH.DURATION_MS,
  dashCooldownMs: player.PLAYER_DASH.COOLDOWN_MS,
  dashInvulnerabilityMs: player.PLAYER_DASH.INVULNERABILITY_MS
} satisfies Record<Exclude<keyof NonNullable<Scenario["player"]>, "invincible">, number | string>;

export const pickupDefaults = {
  heal: repair.HEALTH_PICKUP_HEAL_AMOUNT,
  lifetimeMs: repair.HEALTH_PICKUP_LIFETIME_MS,
  repairCollectRadius: repair.HEALTH_PICKUP_COLLECT_RADIUS,
  repairAttractRadius: repair.HEALTH_PICKUP_ATTRACT_RADIUS,
  repairAttractSpeed: repair.HEALTH_PICKUP_ATTRACT_SPEED,
  xpValue: "1 / enemy default",
  xpCollectRadius: xp.EXPERIENCE_ORB_COLLECT_RADIUS,
  xpAttractRadius: xp.EXPERIENCE_ORB_ATTRACT_RADIUS,
  xpAttractSpeed: xp.EXPERIENCE_ORB_ATTRACT_SPEED
} satisfies Record<keyof NonNullable<Scenario["pickupSettings"]>, number | string>;

export function enemyDefaults(type: EnemyRow["type"]): Fields {
  const base: EnemyDefinition = ENEMY_DEFINITIONS[type];
  const attack = base.attack;
  return {
    hp: base.maxHealth,
    speed: base.moveSpeed,
    contactDamage: base.contactDamage ?? player.PLAYER_ENEMY_CONTACT_DAMAGE,
    healthDropChance: base.healthDropChance,
    experienceOrbCount: base.experienceOrbCount,
    experienceValuePerOrb: base.experienceValuePerOrb,
    ...(attack && {
      bulletDamage: attack.bulletDamage ?? ENEMY_BULLET_DAMAGE,
      bulletSpeed: attack.patterns[0].bulletSpeed,
      attackCooldownMs: attack.cooldownMs,
      firstVolleyDelayMs: attack.firstVolleyDelayMs,
      firstVolleyJitterMs: attack.firstVolleyJitterMs,
      windupMs: attack.windupMs
    })
  };
}

export function label(key: string) {
  return key.replace(/([A-Z])/g, " $1").toLowerCase().replace(/\b(xp|hp)\b/g, s => s.toUpperCase())
    .replace(/ ms$/, " (ms)").replace(/^./, s => s.toUpperCase());
}
