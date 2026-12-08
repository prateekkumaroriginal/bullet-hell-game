export const SETTINGS_STORAGE_KEY = "void-strike:settings";

export const HUD_TOGGLE_KEY_CODE = "KeyH";
export const HUD_TOGGLE_KEY_LABEL = "H";

export type GameSettings = {
  isHudVisible: boolean;
  isHudHotkeyEnabled: boolean;
};

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  isHudVisible: true,
  isHudHotkeyEnabled: true
};

export type GameSettingKey = keyof GameSettings;

/** Rows on the Options screen, in display order. */
export const OPTION_ROWS: readonly { key: GameSettingKey; label: string }[] = [
  { key: "isHudVisible", label: "Show HUD" },
  { key: "isHudHotkeyEnabled", label: `HUD hotkey (${HUD_TOGGLE_KEY_LABEL})` }
];

export const OPTION_STATE_LABELS = {
  ON: "On",
  OFF: "Off"
} as const;
