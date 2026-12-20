import {
  EMBER_RUN_LEVELS,
  IRON_DRIFT_LEVELS,
  OUTER_RIM_LEVELS,
  VOID_HEART_LEVELS
} from "./stage-waves";
import { type WaveDefinition } from "./wave-config";

export const STAGE_IDS = {
  STAGE_1: "stage-1",
  STAGE_2: "stage-2",
  STAGE_3: "stage-3",
  STAGE_4: "stage-4"
} as const;

export type StageId = (typeof STAGE_IDS)[keyof typeof STAGE_IDS];

/**
 * A level's id, which is also what saves store. The boss level, always the
 * last one, uses its stage's own id. Saves from before stages had levels store
 * exactly that for a beaten stage, so they keep working as they are.
 */
export type LevelId = StageId | `${StageId}-${number}`;

/** One run: the player starts with no skills and plays through its waves. */
export type LevelDefinition = {
  id: LevelId;
  stageId: StageId;
  /** 1-based position in its stage. */
  number: number;
  isBossLevel: boolean;
  waves: readonly WaveDefinition[];
};

export type StageDefinition = {
  id: StageId;
  name: string;
  order: number;
  levels: readonly LevelDefinition[];
};

const defineStage = (
  id: StageId,
  order: number,
  name: string,
  levelWaves: readonly (readonly WaveDefinition[])[]
): StageDefinition => ({
  id,
  name,
  order,
  levels: levelWaves.map((waves, levelIndex) => {
    const number = levelIndex + 1;
    const isBossLevel = number === levelWaves.length;

    return {
      id: isBossLevel ? id : `${id}-${number}`,
      stageId: id,
      number,
      isBossLevel,
      waves
    };
  })
});

export const STAGE_DEFINITIONS: readonly StageDefinition[] = [
  defineStage(STAGE_IDS.STAGE_1, 1, "Outer Rim", OUTER_RIM_LEVELS),
  defineStage(STAGE_IDS.STAGE_2, 2, "Iron Drift", IRON_DRIFT_LEVELS),
  defineStage(STAGE_IDS.STAGE_3, 3, "Ember Run", EMBER_RUN_LEVELS),
  defineStage(STAGE_IDS.STAGE_4, 4, "Void Heart", VOID_HEART_LEVELS)
];

/** Every level in the order it is played, across all stages. */
export const LEVEL_DEFINITIONS: readonly LevelDefinition[] =
  STAGE_DEFINITIONS.flatMap((stage) => stage.levels);

export const DEFAULT_STAGE_ID = STAGE_IDS.STAGE_1;
export const DEFAULT_LEVEL_ID: LevelId = `${DEFAULT_STAGE_ID}-1`;

export function isLevelId(value: string): value is LevelId {
  return LEVEL_DEFINITIONS.some((level) => level.id === value);
}

export function getStageDefinition(stageId: StageId): StageDefinition {
  const stageDefinition = STAGE_DEFINITIONS.find((stage) => stage.id === stageId);

  if (!stageDefinition) {
    throw new Error(`Missing stage definition for ${stageId}.`);
  }

  return stageDefinition;
}

export function getLevelDefinition(levelId: LevelId): LevelDefinition {
  const levelDefinition = LEVEL_DEFINITIONS.find((level) => level.id === levelId);

  if (!levelDefinition) {
    throw new Error(`Missing level definition for ${levelId}.`);
  }

  return levelDefinition;
}
