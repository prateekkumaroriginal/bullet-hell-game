import type { KeyboardEvent, PointerEvent } from "react";
import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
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
import {
  ScreenButton,
  ScreenControlRow,
  ScreenFrame,
  ScreenMenuGrid,
  ScreenTitle
} from "./ScreenPrimitives";

const VOLUME_STEP = 1;
const VOLUME_ARROW_STROKE_WIDTH = 3;
const PRIMARY_POINTER_BUTTON = 0;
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

const VolumeArrow = ({
  icon: Icon,
  isAtLimit,
  onClick
}: {
  icon: LucideIcon;
  isAtLimit: boolean;
  onClick: () => void;
}) => (
  <button
    className="grid h-full w-[1.8em] cursor-pointer place-items-center opacity-70 transition-opacity hover:opacity-100 disabled:cursor-default disabled:opacity-25"
    disabled={isAtLimit}
    onClick={onClick}
    tabIndex={-1}
    type="button"
  >
    <Icon className="size-[1.2em]" strokeWidth={VOLUME_ARROW_STROKE_WIDTH} />
  </button>
);

/**
 * A volume row is a slider. Left/Right (or A/D) and the two arrows change it by
 * one step. Pressing a bar sets that level, and dragging keeps following the
 * pointer, down to silent past the left end.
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

  const changeVolume = (nextVolumeStep: number) => {
    const previousVolumeStep = useSettingsStore.getState()[settingKey];

    useSettingsStore.getState().setVolume(settingKey, nextVolumeStep);

    // A tick at the new level lets the player hear what they just chose.
    if (useSettingsStore.getState()[settingKey] !== previousVolumeStep) {
      playUiFocusSound();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const isDecrease = VOLUME_DECREASE_KEYS.has(event.key);

    if (!isDecrease && !VOLUME_INCREASE_KEYS.has(event.key)) {
      return;
    }

    // These keys normally move between menu rows; here they adjust the row.
    event.preventDefault();
    event.stopPropagation();
    changeVolume(volumeStep + (isDecrease ? -VOLUME_STEP : VOLUME_STEP));
  };

  const setVolumeFromPointer = (event: PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();

    changeVolume(Math.ceil(((event.clientX - left) / width) * VOLUME_STEP_MAX));
  };

  return (
    <ScreenControlRow
      aria-label={label}
      aria-valuemax={VOLUME_STEP_MAX}
      aria-valuemin={VOLUME_STEP_MIN}
      aria-valuenow={volumeStep}
      autoFocus={autoFocus}
      className="justify-between"
      onKeyDown={handleKeyDown}
      role="slider"
    >
      <span>{label}</span>
      <div aria-hidden="true" className="flex h-full items-center">
        <VolumeArrow
          icon={ChevronLeft}
          isAtLimit={volumeStep <= VOLUME_STEP_MIN}
          onClick={() => {
            changeVolume(volumeStep - VOLUME_STEP);
          }}
        />
        <div
          className="flex h-full cursor-pointer touch-none items-center"
          onPointerDown={(event) => {
            if (event.button !== PRIMARY_POINTER_BUTTON) {
              return;
            }

            // Capture keeps the drag going when the pointer leaves the bars.
            event.currentTarget.setPointerCapture(event.pointerId);
            setVolumeFromPointer(event);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              setVolumeFromPointer(event);
            }
          }}
        >
          {VOLUME_PIPS.map((pipIndex) => (
            <span className="grid w-2.5 place-items-center" key={pipIndex}>
              <span
                className={cn(
                  "h-4 w-1.5 -skew-x-12 bg-current",
                  pipIndex >= volumeStep && "opacity-25"
                )}
              />
            </span>
          ))}
        </div>
        <VolumeArrow
          icon={ChevronRight}
          isAtLimit={volumeStep >= VOLUME_STEP_MAX}
          onClick={() => {
            changeVolume(volumeStep + VOLUME_STEP);
          }}
        />
      </div>
    </ScreenControlRow>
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
