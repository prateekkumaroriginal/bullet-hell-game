import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DEFAULT_GAME_SETTINGS,
  DEFAULT_TOGGLE_SETTINGS,
  DEFAULT_VOLUME_SETTINGS,
  SETTINGS_STORAGE_KEY,
  VOLUME_STEP_MAX,
  VOLUME_STEP_MIN,
  type GameSettings,
  type ToggleSettingKey,
  type VolumeSettingKey
} from "../config/settings-config";

export type SettingsState = GameSettings & {
  toggleSetting: (key: ToggleSettingKey) => void;
  /** Sets a volume in whole steps; out-of-range values are clamped. */
  setVolume: (key: VolumeSettingKey, volumeStep: number) => void;
};

const TOGGLE_SETTING_KEYS = Object.keys(
  DEFAULT_TOGGLE_SETTINGS
) as ToggleSettingKey[];
const VOLUME_SETTING_KEYS = Object.keys(
  DEFAULT_VOLUME_SETTINGS
) as VolumeSettingKey[];

const clampVolumeStep = (volumeStep: number): number =>
  Math.min(VOLUME_STEP_MAX, Math.max(VOLUME_STEP_MIN, Math.round(volumeStep)));

/**
 * Stored settings are untrusted: the file can be stale or hand-edited. Keep
 * only known keys with the right type and fall back to defaults for the rest.
 */
const readStoredSettings = (stored: unknown): GameSettings => {
  const settings = { ...DEFAULT_GAME_SETTINGS };

  if (typeof stored !== "object" || stored === null) {
    return settings;
  }

  const storedRecord = stored as Record<string, unknown>;

  for (const key of TOGGLE_SETTING_KEYS) {
    const value = storedRecord[key];

    if (typeof value === "boolean") {
      settings[key] = value;
    }
  }

  for (const key of VOLUME_SETTING_KEYS) {
    const value = storedRecord[key];

    if (typeof value === "number" && Number.isFinite(value)) {
      settings[key] = clampVolumeStep(value);
    }
  }

  return settings;
};

/**
 * Player preferences. Kept apart from the game UI store because they outlive
 * a run: `persist` writes them to localStorage on every change and restores
 * them at startup, while the game UI store is reset between runs.
 */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_GAME_SETTINGS,
      toggleSetting: (key) => {
        set((state) => ({ [key]: !state[key] }));
      },
      setVolume: (key, volumeStep) => {
        set({ [key]: clampVolumeStep(volumeStep) });
      }
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      partialize: (state): GameSettings => ({
        isHudVisible: state.isHudVisible,
        isHudHotkeyEnabled: state.isHudHotkeyEnabled,
        masterVolume: state.masterVolume,
        musicVolume: state.musicVolume,
        sfxVolume: state.sfxVolume
      }),
      merge: (stored, current) => ({
        ...current,
        ...readStoredSettings(stored)
      })
    }
  )
);
