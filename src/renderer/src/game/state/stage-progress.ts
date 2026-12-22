import { type EnemyTypeId } from "../config/enemy-config";
import {
  LEVEL_DEFINITIONS,
  type LevelDefinition,
  type LevelId,
  type StageDefinition
} from "../config/stage-config";

export type StageProgressState = {
  clearedLevelIds: readonly LevelId[];
  playedLevelIds: readonly LevelId[];
  discoveredEnemyIds: readonly EnemyTypeId[];
};

export const INITIAL_STAGE_PROGRESS_STATE: StageProgressState = {
  clearedLevelIds: [],
  playedLevelIds: [],
  discoveredEnemyIds: []
};

/**
 * Beating a stage's boss clears the whole stage. Reaching the boss takes every
 * level before it, so this only matters for saves made before levels existed,
 * which know nothing but the beaten boss.
 */
export function isLevelCleared(
  level: LevelDefinition,
  clearedLevelIds: readonly LevelId[]
): boolean {
  return (
    clearedLevelIds.includes(level.id) || clearedLevelIds.includes(level.stageId)
  );
}

/** Until a level has been started once, its details stay a surprise. */
export function isLevelPlayed(
  level: LevelDefinition,
  { clearedLevelIds, playedLevelIds }: StageProgressState
): boolean {
  return playedLevelIds.includes(level.id) || isLevelCleared(level, clearedLevelIds);
}

/** A boss is revealed when it first appears, just like in the archive. */
export function isBossRevealed(
  level: LevelDefinition,
  bossId: EnemyTypeId,
  { clearedLevelIds, discoveredEnemyIds }: StageProgressState
): boolean {
  return discoveredEnemyIds.includes(bossId) || isLevelCleared(level, clearedLevelIds);
}

/** A level opens once the one before it, in any stage, is cleared. */
export function isLevelUnlocked(
  level: LevelDefinition,
  clearedLevelIds: readonly LevelId[]
): boolean {
  const previousLevel = LEVEL_DEFINITIONS[getLevelIndex(level) - 1];

  return !previousLevel || isLevelCleared(previousLevel, clearedLevelIds);
}

export function isStageCompleted(
  stage: StageDefinition,
  clearedLevelIds: readonly LevelId[]
): boolean {
  return clearedLevelIds.includes(stage.id);
}

export function isStageUnlocked(
  stage: StageDefinition,
  clearedLevelIds: readonly LevelId[]
): boolean {
  const firstLevel = stage.levels[0];

  return firstLevel !== undefined && isLevelUnlocked(firstLevel, clearedLevelIds);
}

export function getClearedLevelCount(
  stage: StageDefinition,
  clearedLevelIds: readonly LevelId[]
): number {
  return stage.levels.filter((level) => isLevelCleared(level, clearedLevelIds)).length;
}

/** The level to play after this one. After a boss it is in the next stage. */
export function getNextPlayableLevel(
  currentLevel: LevelDefinition,
  clearedLevelIds: readonly LevelId[]
): LevelDefinition | null {
  const nextLevel = LEVEL_DEFINITIONS[getLevelIndex(currentLevel) + 1];

  return nextLevel && isLevelUnlocked(nextLevel, clearedLevelIds) ? nextLevel : null;
}

/** Where Continue goes without a saved run: the first level not cleared yet. */
export function getContinueLevelId(
  clearedLevelIds: readonly LevelId[]
): LevelId | null {
  if (clearedLevelIds.length === 0) {
    return null;
  }

  const nextLevel = LEVEL_DEFINITIONS.find(
    (level) =>
      !isLevelCleared(level, clearedLevelIds) &&
      isLevelUnlocked(level, clearedLevelIds)
  );

  return nextLevel?.id ?? null;
}

function getLevelIndex(level: LevelDefinition): number {
  return LEVEL_DEFINITIONS.findIndex(({ id }) => id === level.id);
}
