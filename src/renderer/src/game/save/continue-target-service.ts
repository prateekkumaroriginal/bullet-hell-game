import { getContinueLevelId } from "../state/stage-progress";
import {
  deleteActiveRunSave,
  loadActiveRunSave,
  type ValidatedActiveRunSave,
} from "./active-run-save-service";
import { loadProfileSave } from "./profile-save-service";
import { type LevelId } from "../config/stage-config";

export type ContinueTarget =
  | {
      kind: "activeRun";
      save: ValidatedActiveRunSave;
    }
  | {
      kind: "nextLevel";
      selectedLevelId: LevelId;
    };

export type ContinueTargetResult =
  | {
      ok: true;
      target: ContinueTarget;
    }
  | {
      ok: false;
      reason: "missing" | "invalid" | "unavailable";
    };

export async function resolveContinueTarget(): Promise<ContinueTargetResult> {
  const activeRunResult = await loadActiveRunSave();

  if (activeRunResult.ok) {
    return {
      ok: true,
      target: {
        kind: "activeRun",
        save: activeRunResult.save,
      },
    };
  }

  if (activeRunResult.reason === "invalid") {
    return activeRunResult;
  }

  const profileResult = await loadProfileSave();

  if (!profileResult.ok) {
    return {
      ok: false,
      reason: profileResult.reason === "invalid" ? "missing" : profileResult.reason,
    };
  }

  const continueLevelId = getContinueLevelId(
    profileResult.save.clearedStageIds
  );

  if (!continueLevelId) {
    return {
      ok: false,
      reason: "missing",
    };
  }

  return {
    ok: true,
    target: {
      kind: "nextLevel",
      selectedLevelId: continueLevelId,
    },
  };
}

export async function clearCorruptedActiveRunSave(): Promise<void> {
  await deleteActiveRunSave();
}
