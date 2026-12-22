import { PROFILE_SAVE_SCHEMA_VERSION } from "../../../../shared/save-config";
import { type ProfileSave } from "../../../../shared/save-types";
import { type EnemyTypeId } from "../config/enemy-config";
import { type SkillId } from "../config/skill-config";
import { isLevelId, type LevelId } from "../config/stage-config";

/** The saved field is still called `clearedStageIds`; it holds level ids. */
export type ValidatedProfileSave = Omit<ProfileSave, "clearedStageIds" | "playedLevelIds"> & {
  clearedStageIds: readonly LevelId[];
  playedLevelIds: readonly LevelId[];
};

export type LoadValidatedProfileSaveResult =
  | {
      ok: true;
      save: ValidatedProfileSave;
    }
  | {
      ok: false;
      reason: "missing" | "invalid" | "unavailable";
    };

type ProfileMutation = (
  profile: ValidatedProfileSave
) => ValidatedProfileSave;

let profileMutationQueueTail: Promise<unknown> = Promise.resolve();

export async function loadProfileSave(): Promise<LoadValidatedProfileSaveResult> {
  const result = await window.electron?.profileSave.loadProfileSave();

  if (!result) {
    return {
      ok: false,
      reason: "unavailable"
    };
  }

  if (!result.ok) {
    return result;
  }

  return {
    ok: true,
    save: validateProfileSave(result.save)
  };
}

export function markLevelPlayed(levelId: LevelId): Promise<ValidatedProfileSave> {
  return updateProfileSave((profile) => ({
    ...profile,
    playedLevelIds: appendUnique(profile.playedLevelIds, levelId)
  }));
}

export function markLevelCleared(
  levelId: LevelId
): Promise<ValidatedProfileSave> {
  return updateProfileSave((profile) => ({
    ...profile,
    clearedStageIds: appendUnique(profile.clearedStageIds, levelId)
  }));
}

export function markEnemyDiscovered(
  enemyTypeId: EnemyTypeId
): Promise<ValidatedProfileSave> {
  return updateProfileSave((profile) => ({
    ...profile,
    discoveredEnemyIds: appendUnique(
      profile.discoveredEnemyIds,
      enemyTypeId
    )
  }));
}

export function markSkillUnlocked(
  skillId: SkillId
): Promise<ValidatedProfileSave> {
  return updateProfileSave((profile) => ({
    ...profile,
    unlockedSkillIds: appendUnique(profile.unlockedSkillIds, skillId)
  }));
}

function updateProfileSave(
  mutateProfile: ProfileMutation
): Promise<ValidatedProfileSave> {
  const mutation = profileMutationQueueTail.then(async () => {
    const existingProfile = await loadProfileSave();
    const currentProfile = existingProfile.ok
      ? existingProfile.save
      : createEmptyProfileSave();
    const nextProfile = mutateProfile(currentProfile);
    const save = {
      ...nextProfile,
      savedAt: new Date().toISOString()
    } satisfies ProfileSave;

    await window.electron?.profileSave.writeProfileSave(save);

    return validateProfileSave(save);
  });

  profileMutationQueueTail = mutation.catch(() => undefined);

  return mutation;
}

function createEmptyProfileSave(): ValidatedProfileSave {
  return {
    schemaVersion: PROFILE_SAVE_SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    clearedStageIds: [],
    playedLevelIds: [],
    discoveredEnemyIds: [],
    unlockedSkillIds: []
  };
}

function validateProfileSave(save: ProfileSave): ValidatedProfileSave {
  return {
    ...save,
    clearedStageIds: save.clearedStageIds.filter(isLevelId),
    playedLevelIds: (save.playedLevelIds ?? []).filter(isLevelId)
  };
}

function appendUnique<Value>(
  values: readonly Value[],
  value: Value
): readonly Value[] {
  return values.includes(value) ? values : [...values, value];
}
