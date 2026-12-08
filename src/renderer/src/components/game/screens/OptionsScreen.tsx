import {
  OPTION_ROWS,
  OPTION_STATE_LABELS,
  type GameSettingKey
} from "@/game/config/settings-config";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import { useSettingsStore } from "@/game/state/use-settings-store";
import { cn } from "@/lib/utils";
import {
  ScreenButton,
  ScreenCenter,
  ScreenMenuGrid,
  ScreenTitle
} from "./ScreenPrimitives";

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
  settingKey: GameSettingKey;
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

export const OptionsScreen = () => {
  const closeOptions = useGameUiStore((state) => state.closeOptions);

  return (
    <ScreenCenter>
      <div className="flex flex-col items-center gap-7">
        <ScreenTitle>OPTIONS</ScreenTitle>
        <ScreenMenuGrid>
          {OPTION_ROWS.map((row, rowIndex) => (
            <OptionToggle
              autoFocus={rowIndex === 0}
              key={row.key}
              label={row.label}
              settingKey={row.key}
            />
          ))}
          <ScreenButton onClick={closeOptions}>BACK</ScreenButton>
        </ScreenMenuGrid>
      </div>
    </ScreenCenter>
  );
};
