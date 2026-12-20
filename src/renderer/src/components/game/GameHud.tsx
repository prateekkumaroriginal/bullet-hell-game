import { run } from "@/sandbox/runtime";
import { type CSSProperties, useEffect } from "react";
import { BossBar, ComboMeter, DamageVignette, DashMeter } from "./HudEffects";
import { HudPlate } from "./HudPlate";
import { WaveAnnouncement } from "./WaveAnnouncement";
import { PLAYER_TEXTURE_URL } from "@/game/config/player-config";
import { HUD_TOGGLE_KEY_CODE } from "@/game/config/settings-config";
import { GAME_SESSION_PHASES } from "@/game/state/game-session-state";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import { useSettingsStore } from "@/game/state/use-settings-store";
import { cn } from "@/lib/utils";

/** Ship silhouette tinted by the text colour, so it flips with the plate text. */
const shipIconStyle = {
  maskImage: `url(${PLAYER_TEXTURE_URL})`,
  WebkitMaskImage: `url(${PLAYER_TEXTURE_URL})`
} satisfies CSSProperties;

const toRatio = (value: number, total: number): number =>
  total > 0 ? value / total : 0;

export const GameHud = () => {
  const playerHealth = useGameUiStore((state) => state.playerHealth);
  const playerProgression = useGameUiStore((state) => state.playerProgression);
  const wave = useGameUiStore((state) => state.wave);
  const isHudEnabled = useSettingsStore((state) => state.isHudVisible);
  const isAnnouncing = useGameUiStore((state) => state.waveAnnouncement.isVisible);
  // Announcements get the screen to themselves. Enemies only spawn once the
  // announcement ends, so no health or wave information is missed.
  const isHudVisible = isHudEnabled && !isAnnouncing;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== HUD_TOGGLE_KEY_CODE || event.repeat) {
        return;
      }

      const { isHudHotkeyEnabled, toggleSetting } = useSettingsStore.getState();
      const { gameSession } = useGameUiStore.getState();

      if (isHudHotkeyEnabled && gameSession.phase === GAME_SESSION_PHASES.PLAYING) {
        toggleSetting("isHudVisible");
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 z-10 text-white">
      <DamageVignette />
      <WaveAnnouncement />

      <div
        aria-hidden={!isHudVisible}
        className={cn(
          "absolute inset-0 transition-opacity duration-150",
          !isHudVisible && "opacity-0"
        )}
      >
        <section aria-label="Player status" className="absolute left-8 top-7 flex flex-col gap-2">
          <HudPlate
            anchor="start"
            corner={playerHealth.max}
            fill={toRatio(playerHealth.current, playerHealth.max)}
            label="Hull"
            size="large"
            tone="health"
            valueText={`${playerHealth.current} of ${playerHealth.max}`}
          >
            <span className="hud-plate__icon" style={shipIconStyle} />
            <span className="hud-plate__value">{playerHealth.current}</span>
          </HudPlate>
          <HudPlate
            anchor="start"
            fill={toRatio(playerProgression.experience, playerProgression.experienceToNextLevel)}
            label="Experience"
            size="small"
            tone="experience"
            valueText={`Rank ${playerProgression.level}, ${playerProgression.experience} of ${playerProgression.experienceToNextLevel} experience`}
          >
            <span>RANK {playerProgression.level} · XP</span>
          </HudPlate>
          <DashMeter />
        </section>

        {import.meta.env.DEV && run ? (
          <section className="absolute right-8 top-7 flex flex-col items-end gap-1 text-slate-200">
            <strong>{run.name}</strong>
            <span className="text-xs tracking-widest">R · RESTART　 ESC · PAUSE</span>
          </section>
        ) : <section aria-label="Wave status" className="absolute right-8 top-7 flex flex-col items-end gap-2">
          <HudPlate
            anchor="end"
            corner={wave.total}
            fill={toRatio(wave.enemiesRemaining, wave.enemiesTotal)}
            label="Wave"
            size="large"
            tone="wave"
            valueText={`Wave ${wave.current} of ${wave.total}, ${wave.enemiesRemaining} enemies left`}
          >
            <span className="hud-plate__aside">{wave.enemiesRemaining} left</span>
            <span className="hud-plate__spacer" />
            <span className="hud-plate__label">Wave</span>
            <span className="hud-plate__value">{wave.current}</span>
          </HudPlate>
        </section>}

        <ComboMeter />
        <BossBar />

        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/24 to-transparent" />
      </div>
    </div>
  );
};
