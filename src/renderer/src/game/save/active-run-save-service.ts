import { ACTIVE_RUN_SAVE_SCHEMA_VERSION } from "../../../../shared/save-config";
import { type ActiveRunSave } from "../../../../shared/save-types";
import {
  PLAYER_BASE_EXPERIENCE_TO_LEVEL,
  PLAYER_EXPERIENCE_TO_LEVEL_STEP,
  PLAYER_STARTING_LEVEL,
} from "../config/experience-config";
import { PLAYER_MAX_HEALTH } from "../config/player-config";
import {
  isSkillId,
  SKILL_MAX_STACK_COUNT,
  type SkillStackState,
} from "../config/skill-config";
import { getLevelDefinition, isLevelId, type LevelId } from "../config/stage-config";

/** The saved field is still called `selectedStageId`; it holds a level's id. */
export type ValidatedActiveRunSave = ActiveRunSave & {
  selectedStageId: LevelId;
  learnedSkillStacks: readonly SkillStackState[];
};

export type LoadValidatedActiveRunSaveResult =
  | {
      ok: true;
      save: ValidatedActiveRunSave;
    }
  | {
      ok: false;
      reason: "missing" | "invalid" | "unavailable";
    };

export async function hasActiveRunSave(): Promise<boolean> {
  return window.electron?.activeRunSave.hasActiveRunSave() ?? false;
}

export async function loadActiveRunSave(): Promise<LoadValidatedActiveRunSaveResult> {
  const result = await window.electron?.activeRunSave.loadActiveRunSave();

  if (!result) {
    return {
      ok: false,
      reason: "unavailable",
    };
  }

  if (!result.ok) {
    return result;
  }

  if (!isKnownLevelRunSave(result.save)) {
    return {
      ok: false,
      reason: "invalid",
    };
  }

  return {
    ok: true,
    save: result.save,
  };
}

export async function writeActiveRunSave(
  selectedLevelId: LevelId,
  currentWave: number,
  playerHealth: ActiveRunSave["playerHealth"],
  playerProgression: ActiveRunSave["playerProgression"],
  learnedSkillStacks: readonly SkillStackState[],
): Promise<void> {
  const level = getLevelDefinition(selectedLevelId);

  if (currentWave > level.waves.length) {
    await deleteActiveRunSave();
    return;
  }

  const save = {
    schemaVersion: ACTIVE_RUN_SAVE_SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    selectedStageId: selectedLevelId,
    currentWave,
    playerHealth,
    playerProgression,
    learnedSkillStacks,
  } satisfies ActiveRunSave;

  await window.electron?.activeRunSave.writeActiveRunSave(save);
}

export async function deleteActiveRunSave(): Promise<void> {
  await window.electron?.activeRunSave.deleteActiveRunSave();
}

function isKnownLevelRunSave(save: ActiveRunSave): save is ValidatedActiveRunSave {
  return (
    isLevelId(save.selectedStageId) &&
    save.currentWave <= getLevelDefinition(save.selectedStageId).waves.length &&
    save.playerHealth.max >= PLAYER_MAX_HEALTH &&
    save.playerHealth.current <= save.playerHealth.max &&
    isValidPlayerProgression(save.playerProgression) &&
    isValidSkillStackSave(save.learnedSkillStacks)
  );
}

function isValidPlayerProgression(
  playerProgression: ActiveRunSave["playerProgression"],
): boolean {
  const expectedExperienceToNextLevel =
    PLAYER_BASE_EXPERIENCE_TO_LEVEL +
    (playerProgression.level - PLAYER_STARTING_LEVEL) *
      PLAYER_EXPERIENCE_TO_LEVEL_STEP;

  return (
    playerProgression.experienceToNextLevel === expectedExperienceToNextLevel &&
    playerProgression.experience < playerProgression.experienceToNextLevel
  );
}

function isValidSkillStackSave(
  learnedSkillStacks: ActiveRunSave["learnedSkillStacks"],
): learnedSkillStacks is readonly SkillStackState[] {
  const seenSkillIds = new Set<string>();

  for (const skillStack of learnedSkillStacks) {
    if (
      !isSkillId(skillStack.skillId) ||
      seenSkillIds.has(skillStack.skillId) ||
      skillStack.stackCount <= 0 ||
      skillStack.stackCount > SKILL_MAX_STACK_COUNT
    ) {
      return false;
    }

    seenSkillIds.add(skillStack.skillId);
  }

  return true;
}
