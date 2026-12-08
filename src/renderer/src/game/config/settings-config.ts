import { AUDIO_VOLUME } from "./audio-config";

export const SETTINGS_STORAGE_KEY = "void-strike:settings";

export const HUD_TOGGLE_KEY_CODE = "KeyH";
export const HUD_TOGGLE_KEY_LABEL = "H";

/** On/off settings. */
export type ToggleSettings = {
  isHudVisible: boolean;
  isHudHotkeyEnabled: boolean;
};

/** Volume settings, each a whole step from 0 to AUDIO_VOLUME.STEP_COUNT. */
export type VolumeSettings = {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
};

export type GameSettings = ToggleSettings & VolumeSettings;

export const DEFAULT_TOGGLE_SETTINGS: ToggleSettings = {
  isHudVisible: true,
  isHudHotkeyEnabled: true
};

export const DEFAULT_VOLUME_SETTINGS: VolumeSettings = {
  masterVolume: 8,
  musicVolume: 6,
  sfxVolume: 8
};

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  ...DEFAULT_TOGGLE_SETTINGS,
  ...DEFAULT_VOLUME_SETTINGS
};

export type ToggleSettingKey = keyof ToggleSettings;
export type VolumeSettingKey = keyof VolumeSettings;

export const VOLUME_STEP_MIN = 0;
export const VOLUME_STEP_MAX = AUDIO_VOLUME.STEP_COUNT;

export const OPTION_ROW_KINDS = {
  TOGGLE: "toggle",
  VOLUME: "volume"
} as const;

export type OptionRow =
  | { kind: typeof OPTION_ROW_KINDS.TOGGLE; key: ToggleSettingKey; label: string }
  | { kind: typeof OPTION_ROW_KINDS.VOLUME; key: VolumeSettingKey; label: string };

/** Rows on the Options screen, in display order. */
export const OPTION_ROWS: readonly OptionRow[] = [
  { kind: OPTION_ROW_KINDS.VOLUME, key: "masterVolume", label: "Master volume" },
  { kind: OPTION_ROW_KINDS.VOLUME, key: "musicVolume", label: "Music" },
  { kind: OPTION_ROW_KINDS.VOLUME, key: "sfxVolume", label: "Sound effects" },
  { kind: OPTION_ROW_KINDS.TOGGLE, key: "isHudVisible", label: "Show HUD" },
  {
    kind: OPTION_ROW_KINDS.TOGGLE,
    key: "isHudHotkeyEnabled",
    label: `HUD hotkey (${HUD_TOGGLE_KEY_LABEL})`
  }
];

export const OPTION_STATE_LABELS = {
  ON: "On",
  OFF: "Off"
} as const;
