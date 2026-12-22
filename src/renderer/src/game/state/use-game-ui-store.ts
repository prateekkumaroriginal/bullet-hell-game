import { create } from "zustand";
import { PLAYER_MAX_HEALTH } from "../config/player-config";
import {
  PLAYER_BASE_EXPERIENCE_TO_LEVEL,
  PLAYER_STARTING_EXPERIENCE,
  PLAYER_STARTING_LEVEL,
} from "../config/experience-config";
import {
  DEFAULT_LEVEL_ID,
  DEFAULT_STAGE_ID,
  getLevelDefinition,
  type LevelId,
  type StageId
} from "../config/stage-config";
import { getWaveEnemyCount } from "../config/wave-config";
import { type ValidatedProfileSave } from "../save/profile-save-service";
import {
  GAME_SESSION_PHASES,
  INITIAL_GAME_SESSION_STATE,
  INITIAL_WAVE_NUMBER,
  type GameSessionPhase,
  type GameSessionState,
} from "./game-session-state";
import {
  INITIAL_STAGE_PROGRESS_STATE,
  type StageProgressState,
} from "./stage-progress";
import {
  POPUP_MAX_TOAST_COUNT,
  POPUP_MODES,
  type PopupState,
} from "../config/popup-config";
import { COMBO_TIMEOUT_MS } from "../config/combo-config";
import { PLAYER_DASH } from "../config/player-config";
import {
  type BossChangedPayload,
  type ComboChangedPayload,
  type PlayerDashedPayload,
  type RunStats,
  type SkillSelectionStartedPayload,
  type SkillsChangedPayload,
  type PlayerHealthChangedPayload,
  type PlayerProgressionChangedPayload,
  type WaveAnnouncementChangedPayload,
  type WaveChangedPayload,
} from "../events/gameplay-events";

export type PlayerHealthState = PlayerHealthChangedPayload;
export type PlayerProgressionState = PlayerProgressionChangedPayload;
export type WaveState = WaveChangedPayload;
export type WaveAnnouncementState = WaveAnnouncementChangedPayload;
export type ComboState = ComboChangedPayload;
export type DashState = PlayerDashedPayload;
export type BossState = BossChangedPayload;
export type SkillSelectionState = SkillSelectionStartedPayload | null;
export type LearnedSkillsState = SkillsChangedPayload["learnedSkills"];
export type PopupUiState = {
  activeModal: PopupState | null;
  toasts: readonly PopupState[];
};

export type GameUiState = {
  gameSession: GameSessionState;
  stageProgress: StageProgressState;
  /** The stage whose levels the level select lists. */
  levelSelectStageId: StageId;
  playerHealth: PlayerHealthState;
  playerProgression: PlayerProgressionState;
  skillSelection: SkillSelectionState;
  learnedSkills: LearnedSkillsState;
  wave: WaveState;
  waveAnnouncement: WaveAnnouncementState;
  combo: ComboState;
  dash: DashState;
  boss: BossState;
  runStats: RunStats;
  popups: PopupUiState;
  isOptionsOpen: boolean;
  setGameSession: (gameSession: GameSessionState) => void;
  setGameSessionPhase: (phase: GameSessionPhase) => void;
  setCurrentWave: (currentWave: number) => void;
  setStageProgress: (profile: ValidatedProfileSave) => void;
  openLevelSelect: (stageId: StageId) => void;
  setPlayerHealth: (playerHealth: PlayerHealthState) => void;
  setPlayerProgression: (playerProgression: PlayerProgressionState) => void;
  setSkillSelection: (skillSelection: SkillSelectionState) => void;
  setLearnedSkills: (learnedSkills: LearnedSkillsState) => void;
  setWave: (wave: WaveState) => void;
  setWaveAnnouncement: (waveAnnouncement: WaveAnnouncementState) => void;
  setCombo: (combo: ComboState) => void;
  setDash: (dash: DashState) => void;
  setBoss: (boss: BossState) => void;
  setRunStats: (runStats: RunStats) => void;
  showPopup: (popup: PopupState) => void;
  dismissPopup: (popupId: string) => void;
  prunePopupToasts: (currentTimeMs: number, toastDurationMs: number) => void;
  resetGameUiState: () => void;
  openOptions: () => void;
  closeOptions: () => void;
};

const INITIAL_PLAYER_HEALTH: PlayerHealthState = {
  current: PLAYER_MAX_HEALTH,
  max: PLAYER_MAX_HEALTH,
};

const INITIAL_PLAYER_PROGRESSION: PlayerProgressionState = {
  level: PLAYER_STARTING_LEVEL,
  experience: PLAYER_STARTING_EXPERIENCE,
  experienceToNextLevel: PLAYER_BASE_EXPERIENCE_TO_LEVEL,
};

const DEFAULT_LEVEL = getLevelDefinition(DEFAULT_LEVEL_ID);

const INITIAL_WAVE_STATE: WaveState = {
  current: INITIAL_WAVE_NUMBER,
  total: DEFAULT_LEVEL.waves.length,
  enemiesRemaining: DEFAULT_LEVEL.waves[0]
    ? getWaveEnemyCount(DEFAULT_LEVEL.waves[0])
    : 0,
  enemiesTotal: DEFAULT_LEVEL.waves[0]
    ? getWaveEnemyCount(DEFAULT_LEVEL.waves[0])
    : 0,
  isComplete: false,
};

const INITIAL_WAVE_ANNOUNCEMENT_STATE: WaveAnnouncementState = {
  id: 0,
  waveNumber: INITIAL_WAVE_NUMBER,
  totalWaves: DEFAULT_LEVEL.waves.length,
  isVisible: false,
  bossTypeId: null
};

const INITIAL_COMBO_STATE: ComboState = {
  count: 0,
  best: 0,
  timeoutMs: COMBO_TIMEOUT_MS
};

const INITIAL_DASH_STATE: DashState = {
  useCount: 0,
  cooldownMs: PLAYER_DASH.COOLDOWN_MS
};

const INITIAL_RUN_STATS: RunStats = {
  enemiesDefeated: 0,
  elapsedMs: 0
};

const INITIAL_POPUP_STATE: PopupUiState = {
  activeModal: null,
  toasts: [],
};

export const useGameUiStore = create<GameUiState>((set) => ({
  gameSession: INITIAL_GAME_SESSION_STATE,
  stageProgress: INITIAL_STAGE_PROGRESS_STATE,
  levelSelectStageId: DEFAULT_STAGE_ID,
  playerHealth: INITIAL_PLAYER_HEALTH,
  playerProgression: INITIAL_PLAYER_PROGRESSION,
  skillSelection: null,
  learnedSkills: [],
  wave: INITIAL_WAVE_STATE,
  waveAnnouncement: INITIAL_WAVE_ANNOUNCEMENT_STATE,
  combo: INITIAL_COMBO_STATE,
  dash: INITIAL_DASH_STATE,
  boss: null,
  runStats: INITIAL_RUN_STATS,
  popups: INITIAL_POPUP_STATE,
  isOptionsOpen: false,
  setGameSession: (gameSession) => {
    set({ gameSession });
  },
  setGameSessionPhase: (phase) => {
    set((state) => ({
      gameSession: {
        ...state.gameSession,
        phase,
      },
    }));
  },
  setCurrentWave: (currentWave) => {
    set((state) => ({
      gameSession: {
        ...state.gameSession,
        currentWave,
      },
    }));
  },
  setStageProgress: ({ clearedStageIds, playedLevelIds, discoveredEnemyIds }) => {
    set({
      stageProgress: {
        clearedLevelIds: clearedStageIds,
        playedLevelIds,
        discoveredEnemyIds
      }
    });
  },
  openLevelSelect: (stageId) => {
    set((state) => ({
      levelSelectStageId: stageId,
      gameSession: {
        ...state.gameSession,
        phase: GAME_SESSION_PHASES.LEVEL_SELECT
      }
    }));
  },
  setPlayerHealth: (playerHealth) => {
    set({ playerHealth });
  },
  setPlayerProgression: (playerProgression) => {
    set({ playerProgression });
  },
  setSkillSelection: (skillSelection) => {
    set({ skillSelection });
  },
  setLearnedSkills: (learnedSkills) => {
    set({ learnedSkills });
  },
  setWave: (wave) => {
    set({ wave });
  },
  setWaveAnnouncement: (waveAnnouncement) => {
    set({ waveAnnouncement });
  },
  setCombo: (combo) => {
    set({ combo });
  },
  setDash: (dash) => {
    set({ dash });
  },
  setBoss: (boss) => {
    set({ boss });
  },
  setRunStats: (runStats) => {
    set({ runStats });
  },
  showPopup: (popup) => {
    set((state) => {
      if (popup.mode === POPUP_MODES.MODAL) {
        return {
          popups: {
            ...state.popups,
            activeModal: popup,
          },
        };
      }

      const toasts = [
        popup,
        ...state.popups.toasts.filter((toast) => toast.id !== popup.id),
      ].slice(0, POPUP_MAX_TOAST_COUNT);

      return {
        popups: {
          ...state.popups,
          toasts,
        },
      };
    });
  },
  dismissPopup: (popupId) => {
    set((state) => ({
      popups: {
        activeModal:
          state.popups.activeModal?.id === popupId
            ? null
            : state.popups.activeModal,
        toasts: state.popups.toasts.filter((toast) => toast.id !== popupId),
      },
    }));
  },
  prunePopupToasts: (currentTimeMs, toastDurationMs) => {
    set((state) => {
      const hasExpiredToast = state.popups.toasts.some(
        (toast) => currentTimeMs - toast.shownAtMs >= toastDurationMs
      );

      if (!hasExpiredToast) {
        return state;
      }

      return {
        popups: {
          ...state.popups,
          toasts: state.popups.toasts.filter(
            (toast) => currentTimeMs - toast.shownAtMs < toastDurationMs
          )
        }
      };
    });
  },
  resetGameUiState: () => {
    set({
      gameSession: INITIAL_GAME_SESSION_STATE,
      playerHealth: INITIAL_PLAYER_HEALTH,
      playerProgression: INITIAL_PLAYER_PROGRESSION,
      skillSelection: null,
      learnedSkills: [],
      wave: INITIAL_WAVE_STATE,
      waveAnnouncement: INITIAL_WAVE_ANNOUNCEMENT_STATE,
      combo: INITIAL_COMBO_STATE,
      dash: INITIAL_DASH_STATE,
      boss: null,
      runStats: INITIAL_RUN_STATS,
      popups: INITIAL_POPUP_STATE,
      isOptionsOpen: false
    });
  },
  openOptions: () => {
    set({ isOptionsOpen: true });
  },
  closeOptions: () => {
    set({ isOptionsOpen: false });
  }
}));

/**
 * Whether game time is moving. CSS animations that mirror game timers must hold
 * whenever this is false. The boss intro freezes the game without leaving the
 * playing phase.
 */
export const selectIsGameTimeRunning = ({
  gameSession,
  waveAnnouncement
}: GameUiState): boolean =>
  gameSession.phase === GAME_SESSION_PHASES.PLAYING &&
  !(waveAnnouncement.isVisible && waveAnnouncement.bossTypeId !== null);
