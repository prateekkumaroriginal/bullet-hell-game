import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DEFAULT_GAME_SETTINGS,
  SETTINGS_STORAGE_KEY,
  type GameSettingKey,
  type GameSettings
} from "../config/settings-config";

export type SettingsState = GameSettings & {
  toggleSetting: (key: GameSettingKey) => void;
};

const SETTING_KEYS = Object.keys(DEFAULT_GAME_SETTINGS) as GameSettingKey[];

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

  for (const key of SETTING_KEYS) {
    const value = storedRecord[key];

    if (typeof value === "boolean") {
      settings[key] = value;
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
      }
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      partialize: (state): GameSettings => ({
        isHudVisible: state.isHudVisible,
        isHudHotkeyEnabled: state.isHudHotkeyEnabled
      }),
      merge: (stored, current) => ({
        ...current,
        ...readStoredSettings(stored)
      })
    }
  )
);
