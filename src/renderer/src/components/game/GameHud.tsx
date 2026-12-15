import { run } from "@/sandbox/runtime";
import { type CSSProperties, useEffect } from "react";
import { BossBar, ComboMeter, DamageVignette, DashMeter } from "./HudEffects";
import { HudPlate } from "./HudPlate";
import { PLAYER_TEXTURE_URL } from "@/game/config/player-config";
import { HUD_TOGGLE_KEY_CODE } from "@/game/config/settings-config";
import { WAVE_ANNOUNCEMENT_DURATION_MS } from "@/game/config/wave-config";
import { GAME_SESSION_PHASES } from "@/game/state/game-session-state";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import { useSettingsStore } from "@/game/state/use-settings-store";
import { cn } from "@/lib/utils";

const WAVE_ANNOUNCEMENT_TEXT_SHADOW =
  "0 0 3px rgba(255,255,255,0.95), 0 0 10px rgba(255,22,54,0.98), 0 0 26px rgba(155,0,22,0.92), 0 0 54px rgba(80,0,8,0.78)";
const WAVE_ANNOUNCEMENT_ARC_FILTER =
  "drop-shadow(0 0 3px rgba(255,255,255,0.95)) drop-shadow(0 0 10px rgba(255,22,54,0.98)) drop-shadow(0 0 28px rgba(120,0,14,0.92))";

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
  const waveAnnouncement = useGameUiStore((state) => state.waveAnnouncement);
  const isHudVisible = useSettingsStore((state) => state.isHudVisible);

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
            valueText={`Level ${playerProgression.level}, ${playerProgression.experience} of ${playerProgression.experienceToNextLevel} experience`}
          >
            <span>LV {playerProgression.level} · XP</span>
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

      {waveAnnouncement.isVisible && (
        <section
          className="absolute inset-0 grid place-items-center"
          key={waveAnnouncement.id}
        >
          <div
            className="wave-announcement relative grid w-[min(30rem,calc(100vw-2rem))] place-items-center text-center"
            style={
              {
                "--wave-announcement-duration": `${WAVE_ANNOUNCEMENT_DURATION_MS}ms`,
              } as CSSProperties
            }
          >
            <svg
              aria-hidden="true"
              className="absolute top-2 h-52 w-80 max-w-[74vw] overflow-visible"
              preserveAspectRatio="none"
              style={{ filter: WAVE_ANNOUNCEMENT_ARC_FILTER }}
              viewBox="0 0 320 208"
            >
              <path
                className="fill-none stroke-white"
                d="M 92 20 C 48 48 32 92 40 148"
                strokeLinecap="round"
                strokeWidth="4"
                vectorEffect="non-scaling-stroke"
              />
              <path
                className="fill-none stroke-white"
                d="M 228 20 C 272 48 288 92 280 148"
                strokeLinecap="round"
                strokeWidth="4"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <div
              className="relative text-3xl font-black uppercase italic tracking-[0.34em] text-white max-md:text-xl"
              style={{ textShadow: WAVE_ANNOUNCEMENT_TEXT_SHADOW }}
            >
              {waveAnnouncement.bossName === null ? "Wave" : "Warning"}
            </div>
            {waveAnnouncement.bossName === null ? (
              <div
                className="relative mt-2 font-mono text-[8.5rem] font-black italic leading-[0.78] text-white max-md:text-[5.75rem]"
                style={{ textShadow: WAVE_ANNOUNCEMENT_TEXT_SHADOW }}
              >
                {waveAnnouncement.waveNumber}
              </div>
            ) : (
              <div
                className="relative flex h-[6.6rem] items-center whitespace-nowrap text-6xl font-black uppercase italic tracking-[0.08em] text-white max-md:h-[4.5rem] max-md:text-4xl"
                style={{ textShadow: WAVE_ANNOUNCEMENT_TEXT_SHADOW }}
              >
                {waveAnnouncement.bossName}
              </div>
            )}
            <div
              className="relative mt-6 whitespace-nowrap text-5xl font-black uppercase italic tracking-[0.14em] text-white max-md:text-3xl"
              style={{ textShadow: WAVE_ANNOUNCEMENT_TEXT_SHADOW }}
            >
              {waveAnnouncement.bossName === null ? "Incoming !!!" : "Boss !!!"}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
