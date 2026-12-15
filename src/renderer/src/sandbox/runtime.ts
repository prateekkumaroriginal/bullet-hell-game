import type { Scenario, EnemyRow } from "../../../shared/scenario";
import { ENEMY_DEFINITIONS, type EnemyDefinition } from "@/game/config/enemy-config";
import { PLAYER_MAX_HEALTH } from "@/game/config/player-config";
import { experienceToLevel, PLAYER_STARTING_LEVEL } from "@/game/config/experience-config";
import { SKILL_DEFINITIONS, getSkillRuntimeModifiers } from "@/game/config/skill-config";
import type { ArenaBounds } from "@/game/systems/ArenaBounds";
import type { EnemyController } from "@/game/systems/EnemyController";
import type { HealthPickupPool } from "@/game/systems/HealthPickupPool";
import type { ExperienceOrbPool } from "@/game/systems/ExperienceOrbPool";
import { schedule } from "./schedule";

const PICKUP_INSET = 0.2;

export function initialState(data: Scenario) {
  const skills = SKILL_DEFINITIONS.flatMap(({ id }) => {
    const stackCount = data.skills?.[id] ?? 0;
    return stackCount ? [{ skillId: id, stackCount }] : [];
  });
  const level = data.player?.level ?? PLAYER_STARTING_LEVEL;
  const experienceToNextLevel = experienceToLevel(level);
  const maxHp = (data.player?.maxHp ?? PLAYER_MAX_HEALTH) + getSkillRuntimeModifiers(skills).maxHealthBonus;
  const hp = data.player?.hp ?? maxHp;
  const experience = data.player?.xp ?? 0;
  if (hp > maxHp) throw Error(`Starting HP exceeds maximum HP (${maxHp}).`);
  if (experience >= experienceToNextLevel) throw Error(`Starting XP must be below ${experienceToNextLevel} at level ${level}.`);
  return { hp, skills, progression: { level, experience, experienceToNextLevel } };
}

function enemyDefinition(row: EnemyRow): EnemyDefinition {
  const base: EnemyDefinition = ENEMY_DEFINITIONS[row.type];
  const attack = base.attack;
  return {
    ...base,
    contactDamage: row.contactDamage ?? base.contactDamage,
    moveSpeed: row.speed ?? base.moveSpeed,
    maxHealth: row.hp ?? base.maxHealth,
    healthDropChance: row.healthDropChance ?? base.healthDropChance,
    experienceOrbCount: row.experienceOrbCount ?? base.experienceOrbCount,
    experienceValuePerOrb: row.experienceValuePerOrb ?? base.experienceValuePerOrb,
    attack: attack && {
      bulletDamage: row.bulletDamage ?? attack.bulletDamage,
      cooldownMs: row.attackCooldownMs ?? attack.cooldownMs,
      firstVolleyDelayMs: row.firstVolleyDelayMs ?? attack.firstVolleyDelayMs,
      firstVolleyJitterMs: row.firstVolleyJitterMs ?? attack.firstVolleyJitterMs,
      windupMs: row.windupMs ?? attack.windupMs,
      patterns: attack.patterns.map(pattern => ({ ...pattern, bulletSpeed: row.bulletSpeed ?? pattern.bulletSpeed }))
    }
  };
}

function coordinate(size: number) {
  return size * (PICKUP_INSET + Math.random() * (1 - PICKUP_INSET - PICKUP_INSET));
}

// Keep one cursor per row. A full pool delays its own row without losing events.
export function createTimeline(data: Scenario, arena: ArenaBounds, enemies: EnemyController,
  repairs: HealthPickupPool, orbs: ExperienceOrbPool) {
  const rows = [
    ...(data.enemies ?? []).map(row => {
      const definition = enemyDefinition(row);
      return { row, spawn: () => enemies.spawnEnemy(definition) !== null };
    }),
    ...(data.pickups ?? []).map(row => ({
      row,
      spawn: () => {
        const x = coordinate(arena.width);
        const y = coordinate(arena.height);
        return row.type === "repair" ? repairs.spawn(x, y) : orbs.spawn({ x, y, value: data.pickupSettings?.xpValue ?? 1 });
      }
    }))
  ];
  return schedule(rows);
}

export let run: Scenario | undefined;
export function setRun(data?: Scenario) {
  run = data;
}
