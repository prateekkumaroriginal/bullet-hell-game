import {
  AUDIO_VOLUME,
  LARGE_ENEMY_KILL_RATE,
  MUSIC_MIX,
  MUSIC_TRACK_IDS,
  SFX_IDS,
  STAT_TICK_RATE,
  type MusicTrackId
} from "../config/audio-config";
import { LARGE_ENEMY_RADIUS } from "../config/fx-config";
import { type VolumeSettings } from "../config/settings-config";
import { GAMEPLAY_EVENTS, onGameplayEvent } from "../events/gameplay-events";
import { type CombatFeedback } from "../fx/combat-feedback";
import {
  GAME_SESSION_PHASES,
  type GameSessionPhase
} from "../state/game-session-state";
import { useGameUiStore } from "../state/use-game-ui-store";
import { useSettingsStore } from "../state/use-settings-store";
import { audioEngine } from "./audio-engine";

/**
 * The game-facing side of audio: it decides *what* should sound and *when*,
 * and the engine decides how. Nothing else in the app talks to the engine.
 */

const MUSIC_TRACK_BY_PHASE = {
  [GAME_SESSION_PHASES.IDLE]: MUSIC_TRACK_IDS.MENU,
  [GAME_SESSION_PHASES.ARCHIVE]: MUSIC_TRACK_IDS.MENU,
  [GAME_SESSION_PHASES.STAGE_SELECT]: MUSIC_TRACK_IDS.MENU,
  [GAME_SESSION_PHASES.PLAYING]: MUSIC_TRACK_IDS.RUN,
  [GAME_SESSION_PHASES.POPUP]: MUSIC_TRACK_IDS.RUN,
  [GAME_SESSION_PHASES.SKILL_SELECT]: MUSIC_TRACK_IDS.RUN,
  [GAME_SESSION_PHASES.PAUSED]: MUSIC_TRACK_IDS.RUN,
  [GAME_SESSION_PHASES.GAME_OVER]: MUSIC_TRACK_IDS.MENU,
  [GAME_SESSION_PHASES.STAGE_COMPLETE]: MUSIC_TRACK_IDS.MENU
} satisfies Record<GameSessionPhase, MusicTrackId>;

/** Phases where the world is on hold, so the run music steps into the background. */
const MUSIC_MUFFLED_PHASES: ReadonlySet<GameSessionPhase> = new Set([
  GAME_SESSION_PHASES.PAUSED,
  GAME_SESSION_PHASES.POPUP,
  GAME_SESSION_PHASES.SKILL_SELECT
]);

const noop = (): void => {};

/**
 * Sounds for combat "facts", shaped like `CombatFeedback` so the scene can
 * route one event to both visuals and audio. The engine throttles each sound,
 * so these are safe to call many times per frame.
 */
export const combatAudio: CombatFeedback & {
  levelUp(): void;
  playerDestroyed(): void;
  stageCleared(): void;
} = {
  enemySpawnWarned: noop,
  enemySpawned: noop,
  enemyHit: () => {
    audioEngine.playSfx(SFX_IDS.ENEMY_HIT);
  },
  enemyKilled: (_x, _y, _typeId, radius) => {
    audioEngine.playSfx(
      SFX_IDS.ENEMY_KILLED,
      radius >= LARGE_ENEMY_RADIUS ? LARGE_ENEMY_KILL_RATE : 1
    );
  },
  enemyFired: () => {
    audioEngine.playSfx(SFX_IDS.ENEMY_FIRE);
  },
  enemyLunged: () => {
    audioEngine.playSfx(SFX_IDS.ENEMY_LUNGE);
  },
  bossPhaseChanged: () => {
    audioEngine.playSfx(SFX_IDS.BOSS_PHASE);
  },
  bossPulled: () => {
    audioEngine.playSfx(SFX_IDS.BOSS_PULL);
  },
  bossDefeated: () => {
    audioEngine.playSfx(SFX_IDS.BOSS_DEFEATED);
  },
  playerDamaged: () => {
    audioEngine.playSfx(SFX_IDS.PLAYER_DAMAGED);
  },
  playerDashed: () => {
    audioEngine.playSfx(SFX_IDS.PLAYER_DASH);
  },
  weaponFired: () => {
    audioEngine.playSfx(SFX_IDS.WEAPON_FIRE);
  },
  experienceCollected: () => {
    audioEngine.playSfx(SFX_IDS.EXPERIENCE_COLLECTED);
  },
  chainArced: () => {
    audioEngine.playSfx(SFX_IDS.CHAIN_ARC);
  },
  healthCollected: () => {
    audioEngine.playSfx(SFX_IDS.HEALTH_COLLECTED);
  },
  levelUp: () => {
    audioEngine.playSfx(SFX_IDS.LEVEL_UP);
  },
  playerDestroyed: () => {
    audioEngine.playSfx(SFX_IDS.PLAYER_DESTROYED);
    // The music cuts out with the ship; the result screen brings it back.
    audioEngine.setMusicTrack(null, MUSIC_MIX.DEATH_FADE_S);
  },
  stageCleared: () => {
    audioEngine.playSfx(SFX_IDS.STAGE_CLEAR);
  }
};

/** Moving the highlight between menu items. */
export const playUiFocusSound = (): void => {
  audioEngine.playSfx(SFX_IDS.UI_FOCUS);
};

/** Activating a menu item. */
export const playUiConfirmSound = (): void => {
  audioEngine.playSfx(SFX_IDS.UI_CONFIRM);
};

/**
 * One tick of a result-screen number counting up. `progress` runs from 0 to 1
 * over the count and raises the pitch, so the tally sounds like it is climbing.
 */
export const playStatTickSound = (progress: number): void => {
  audioEngine.playSfx(
    SFX_IDS.STAT_TICK,
    STAT_TICK_RATE.START +
      (STAT_TICK_RATE.END - STAT_TICK_RATE.START) * progress
  );
};

/** Locking in a skill card. */
export const playSkillPickedSound = (): void => {
  audioEngine.playSfx(SFX_IDS.SKILL_PICKED);
};

const toGain = (volumeStep: number): number =>
  (volumeStep / AUDIO_VOLUME.STEP_COUNT) ** AUDIO_VOLUME.CURVE_EXPONENT;

const applyVolumeSettings = (settings: VolumeSettings): void => {
  audioEngine.setVolumes({
    master: toGain(settings.masterVolume),
    music: toGain(settings.musicVolume),
    sfx: toGain(settings.sfxVolume)
  });
};

const applySessionPhase = (
  phase: GameSessionPhase,
  previousPhase: GameSessionPhase | null
): void => {
  const track = MUSIC_TRACK_BY_PHASE[phase];

  // Only switch when the phase calls for a different track. Pausing and
  // resuming must not restart music that was deliberately faded out.
  if (previousPhase === null || track !== MUSIC_TRACK_BY_PHASE[previousPhase]) {
    audioEngine.setMusicTrack(track);
  }

  audioEngine.setMusicMuffled(MUSIC_MUFFLED_PHASES.has(phase));

  if (phase === GAME_SESSION_PHASES.PAUSED) {
    audioEngine.playSfx(SFX_IDS.PAUSE);
  } else if (
    previousPhase === GAME_SESSION_PHASES.PAUSED &&
    phase === GAME_SESSION_PHASES.PLAYING
  ) {
    audioEngine.playSfx(SFX_IDS.RESUME);
  }
};

/**
 * Start audio and keep it in step with the game: music follows the session
 * phase, volumes follow the settings. Returns a function that undoes the
 * wiring (the audio device itself stays open for the life of the app).
 */
export function bindGameAudio(): () => void {
  audioEngine.start();
  applyVolumeSettings(useSettingsStore.getState());
  applySessionPhase(useGameUiStore.getState().gameSession.phase, null);

  const removeListeners = [
    useSettingsStore.subscribe(applyVolumeSettings),
    useGameUiStore.subscribe((state, previousState) => {
      const phase = state.gameSession.phase;
      const previousPhase = previousState.gameSession.phase;

      if (phase !== previousPhase) {
        applySessionPhase(phase, previousPhase);
      }
    }),
    // A new run always gets its music, even one started from the pause menu
    // after the ship was destroyed (same phase before and after).
    onGameplayEvent(GAMEPLAY_EVENTS.GAME_STARTED, () => {
      audioEngine.setMusicTrack(MUSIC_TRACK_IDS.RUN);
    }),
    onGameplayEvent(GAMEPLAY_EVENTS.WAVE_ANNOUNCEMENT_CHANGED, (announcement) => {
      if (announcement.isVisible) {
        audioEngine.playSfx(
          announcement.bossName === null
            ? SFX_IDS.WAVE_START
            : SFX_IDS.BOSS_WARNING
        );
      }
    })
  ];

  return () => {
    for (const removeListener of removeListeners) {
      removeListener();
    }
  };
}
