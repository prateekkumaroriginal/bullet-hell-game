import { run } from "@/sandbox/runtime";
import {
  GAMEPLAY_EVENTS,
  onGameplayEvent,
} from "../events/gameplay-events";
import {
  deleteActiveRunSave,
  writeActiveRunSave,
} from "../save/active-run-save-service";
import {
  markEnemyDiscovered,
  markLevelCleared,
  markLevelPlayed,
  markSkillUnlocked,
  type ValidatedProfileSave
} from "../save/profile-save-service";
import { POPUP_IDS } from "../config/popup-config";
import { GAME_SESSION_PHASES } from "./game-session-state";
import { showPopupOnce } from "./popup-ui-service";
import { useGameUiStore } from "./use-game-ui-store";

function showStageProgress(profile: ValidatedProfileSave): void {
  useGameUiStore.getState().setStageProgress(profile);
}

export function bindGameUiStoreToGameplayEvents(): () => void {
  const removeGameStartedListener = onGameplayEvent(
    GAMEPLAY_EVENTS.GAME_STARTED,
    (gameSession) => {
      if (!import.meta.env.DEV || !run) {
        void writeActiveRunSave(
          gameSession.selectedLevelId,
          gameSession.currentWave,
          gameSession.playerHealth,
          gameSession.playerProgression,
          gameSession.learnedSkillStacks
        );
        void markLevelPlayed(gameSession.selectedLevelId).then(showStageProgress);
      }
      useGameUiStore.getState().setGameSession({
        phase: GAME_SESSION_PHASES.PLAYING,
        selectedLevelId: gameSession.selectedLevelId,
        currentWave: gameSession.currentWave,
        totalWaves: gameSession.totalWaves,
      });
      if (!import.meta.env.DEV || !run) showPopupOnce(POPUP_IDS.CONTROLS);
    },
  );
  const removeGameOverListener = onGameplayEvent(
    GAMEPLAY_EVENTS.GAME_OVER,
    (gameSession) => {
      const totalWaves = useGameUiStore.getState().gameSession.totalWaves;

      if (!import.meta.env.DEV || !run) void deleteActiveRunSave();
      useGameUiStore.getState().setRunStats(gameSession.runStats);
      useGameUiStore.getState().setGameSession({
        phase: GAME_SESSION_PHASES.GAME_OVER,
        selectedLevelId: gameSession.selectedLevelId,
        currentWave: gameSession.currentWave,
        totalWaves,
      });
    },
  );
  const removeGamePausedListener = onGameplayEvent(
    GAMEPLAY_EVENTS.GAME_PAUSED,
    () => {
      useGameUiStore.getState().setGameSessionPhase(GAME_SESSION_PHASES.PAUSED);
    },
  );
  const removeGameResumedListener = onGameplayEvent(
    GAMEPLAY_EVENTS.GAME_RESUMED,
    () => {
      useGameUiStore.getState().setGameSessionPhase(GAME_SESSION_PHASES.PLAYING);
    },
  );
  const removeSkillSelectionStartedListener = onGameplayEvent(
    GAMEPLAY_EVENTS.SKILL_SELECTION_STARTED,
    (skillSelection) => {
      useGameUiStore.getState().setSkillSelection(skillSelection);
      useGameUiStore
        .getState()
        .setGameSessionPhase(GAME_SESSION_PHASES.SKILL_SELECT);
    },
  );
  const removeSkillSelectionEndedListener = onGameplayEvent(
    GAMEPLAY_EVENTS.SKILL_SELECTION_ENDED,
    () => {
      useGameUiStore.getState().setSkillSelection(null);
      useGameUiStore.getState().setGameSessionPhase(GAME_SESSION_PHASES.PLAYING);
    },
  );
  const removeSkillsChangedListener = onGameplayEvent(
    GAMEPLAY_EVENTS.SKILLS_CHANGED,
    (skills) => {
      useGameUiStore.getState().setLearnedSkills(skills.learnedSkills);
    },
  );
  const removeSkillAcquiredListener = onGameplayEvent(
    GAMEPLAY_EVENTS.SKILL_ACQUIRED,
    ({ skillId }) => {
      if (!import.meta.env.DEV || !run) void markSkillUnlocked(skillId);
    }
  );
  const removeEnemyDiscoveredListener = onGameplayEvent(
    GAMEPLAY_EVENTS.ENEMY_DISCOVERED,
    ({ enemyTypeId }) => {
      if (!import.meta.env.DEV || !run) {
        void markEnemyDiscovered(enemyTypeId).then(showStageProgress);
      }
    }
  );
  const removeLevelCompleteListener = onGameplayEvent(
    GAMEPLAY_EVENTS.LEVEL_COMPLETE,
    (gameSession) => {
      if (import.meta.env.DEV && run) return;
      void (async () => {
        await deleteActiveRunSave();
        showStageProgress(await markLevelCleared(gameSession.selectedLevelId));
      })();
      useGameUiStore.getState().setRunStats(gameSession.runStats);
      useGameUiStore.getState().setGameSession({
        phase: GAME_SESSION_PHASES.LEVEL_COMPLETE,
        selectedLevelId: gameSession.selectedLevelId,
        currentWave: gameSession.currentWave,
        totalWaves: gameSession.totalWaves,
      });
    },
  );
  const removeWaveCompletedListener = onGameplayEvent(
    GAMEPLAY_EVENTS.WAVE_COMPLETED,
    (waveProgress) => {
      if (!import.meta.env.DEV || !run) void writeActiveRunSave(
        waveProgress.selectedLevelId,
        waveProgress.nextWave,
        waveProgress.playerHealth,
        waveProgress.playerProgression,
        waveProgress.learnedSkillStacks,
      );
    },
  );
  const removeHealthListener = onGameplayEvent(
    GAMEPLAY_EVENTS.PLAYER_HEALTH_CHANGED,
    (playerHealth) => {
      useGameUiStore.getState().setPlayerHealth(playerHealth);
    },
  );
  const removeProgressionListener = onGameplayEvent(
    GAMEPLAY_EVENTS.PLAYER_PROGRESSION_CHANGED,
    (playerProgression) => {
      useGameUiStore.getState().setPlayerProgression(playerProgression);
    },
  );
  const removeWaveListener = onGameplayEvent(
    GAMEPLAY_EVENTS.WAVE_CHANGED,
    (wave) => {
      useGameUiStore.getState().setWave(wave);
      useGameUiStore.getState().setCurrentWave(wave.current);
    },
  );
  const removeWaveAnnouncementListener = onGameplayEvent(
    GAMEPLAY_EVENTS.WAVE_ANNOUNCEMENT_CHANGED,
    (waveAnnouncement) => {
      useGameUiStore.getState().setWaveAnnouncement(waveAnnouncement);
    },
  );
  const removeComboListener = onGameplayEvent(
    GAMEPLAY_EVENTS.COMBO_CHANGED,
    (combo) => {
      useGameUiStore.getState().setCombo(combo);
    }
  );
  const removeDashListener = onGameplayEvent(
    GAMEPLAY_EVENTS.PLAYER_DASHED,
    (dash) => {
      useGameUiStore.getState().setDash(dash);
    }
  );
  const removeBossListener = onGameplayEvent(
    GAMEPLAY_EVENTS.BOSS_CHANGED,
    (boss) => {
      useGameUiStore.getState().setBoss(boss);
    }
  );
  return () => {
    removeBossListener();
    removeDashListener();
    removeComboListener();
    removeGameStartedListener();
    removeGameOverListener();
    removeGamePausedListener();
    removeGameResumedListener();
    removeSkillSelectionStartedListener();
    removeSkillSelectionEndedListener();
    removeSkillsChangedListener();
    removeSkillAcquiredListener();
    removeEnemyDiscoveredListener();
    removeWaveCompletedListener();
    removeLevelCompleteListener();
    removeHealthListener();
    removeProgressionListener();
    removeWaveListener();
    removeWaveAnnouncementListener();
  };
}
