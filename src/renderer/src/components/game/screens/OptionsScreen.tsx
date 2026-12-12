import type { KeyboardEvent } from "react";
import { playUiFocusSound } from "@/game/audio/game-audio";
import {
  OPTION_ROW_KINDS,
  OPTION_ROWS,
  OPTION_STATE_LABELS,
  VOLUME_STEP_MAX,
  VOLUME_STEP_MIN,
  type ToggleSettingKey,
  type VolumeSettingKey
} from "@/game/config/settings-config";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import { useSettingsStore } from "@/game/state/use-settings-store";
import { cn } from "@/lib/utils";
import { ScreenButton, ScreenFrame, ScreenMenuGrid, ScreenTitle } from "./ScreenPrimitives";

const VOLUME_STEP = 1;
const VOLUME_DECREASE_KEYS = new Set(["ArrowLeft", "a", "A"]);
const VOLUME_INCREASE_KEYS = new Set(["ArrowRight", "d", "D"]);
const VOLUME_PIPS = Array.from({ length: VOLUME_STEP_MAX }, (_, pipIndex) => pipIndex);

/**
 * A setting row is a ScreenButton acting as a switch, so it joins the shared
 * keyboard menu navigation and toggles with Enter, Space or a click.
 */
const OptionToggle = ({
  autoFocus,
  label,
  settingKey
}: {
  autoFocus?: boolean;
  label: string;
  settingKey: ToggleSettingKey;
}) => {
  const isEnabled = useSettingsStore((state) => state[settingKey]);
  const toggleSetting = useSettingsStore((state) => state.toggleSetting);

  return (
    <ScreenButton
      aria-checked={isEnabled}
      autoFocus={autoFocus}
      className="justify-between"
      onClick={() => {
        toggleSetting(settingKey);
      }}
      role="switch"
    >
      <span>{label}</span>
      <span className={cn(!isEnabled && "opacity-50")}>
        {isEnabled ? OPTION_STATE_LABELS.ON : OPTION_STATE_LABELS.OFF}
      </span>
    </ScreenButton>
  );
};

/**
 * A volume row is a ScreenButton acting as a slider. Left/Right (or A/D)
 * change the level; Enter, Space or a click steps it up and wraps back to
 * silent after the top, so it also works with the mouse alone.
 */
const OptionVolume = ({
  autoFocus,
  label,
  settingKey
}: {
  autoFocus?: boolean;
  label: string;
  settingKey: VolumeSettingKey;
}) => {
  const volumeStep = useSettingsStore((state) => state[settingKey]);
  const setVolume = useSettingsStore((state) => state.setVolume);

  const changeVolume = (nextVolumeStep: number) => {
    setVolume(settingKey, nextVolumeStep);
    // A tick at the new level lets the player hear what they just chose.
    playUiFocusSound();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const isDecrease = VOLUME_DECREASE_KEYS.has(event.key);

    if (!isDecrease && !VOLUME_INCREASE_KEYS.has(event.key)) {
      return;
    }

    // These keys normally move between menu rows; here they adjust the row.
    event.preventDefault();
    event.stopPropagation();
    changeVolume(volumeStep + (isDecrease ? -VOLUME_STEP : VOLUME_STEP));
  };

  return (
    <ScreenButton
      aria-label={label}
      aria-valuemax={VOLUME_STEP_MAX}
      aria-valuemin={VOLUME_STEP_MIN}
      aria-valuenow={volumeStep}
      autoFocus={autoFocus}
      className="justify-between"
      onClick={() => {
        changeVolume(
          volumeStep >= VOLUME_STEP_MAX ? VOLUME_STEP_MIN : volumeStep + VOLUME_STEP
        );
      }}
      onKeyDown={handleKeyDown}
      role="slider"
    >
      <span>{label}</span>
      <span aria-hidden="true" className="flex items-center gap-1">
        {VOLUME_PIPS.map((pipIndex) => (
          <span
            className={cn(
              "h-4 w-1.5 -skew-x-12 bg-current",
              pipIndex >= volumeStep && "opacity-25"
            )}
            key={pipIndex}
          />
        ))}
      </span>
    </ScreenButton>
  );
};

export const OptionsScreen = () => {
  const closeOptions = useGameUiStore((state) => state.closeOptions);

  return (
    <ScreenFrame className="orbit-menu options-menu">
      <div className="orbit-menu__stack">
        <ScreenTitle>OPTIONS</ScreenTitle>
        <ScreenMenuGrid className="orbit-menu__rows">
          {OPTION_ROWS.map((row, rowIndex) =>
            row.kind === OPTION_ROW_KINDS.VOLUME ? (
              <OptionVolume
                autoFocus={rowIndex === 0}
                key={row.key}
                label={row.label}
                settingKey={row.key}
              />
            ) : (
              <OptionToggle
                autoFocus={rowIndex === 0}
                key={row.key}
                label={row.label}
                settingKey={row.key}
              />
            )
          )}
        </ScreenMenuGrid>
        <ScreenButton className="orbit-menu__back" onClick={closeOptions}>
          BACK
        </ScreenButton>
      </div>
    </ScreenFrame>
  );
};
