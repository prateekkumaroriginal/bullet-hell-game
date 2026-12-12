import { type CSSProperties, useEffect, useRef, useState } from "react";
import {
  COMBO_ENABLED,
  COMBO_MIN_DISPLAY_COUNT
} from "@/game/config/combo-config";
import { PLAYER_DASH_KEY_LABEL } from "@/game/config/player-config";
import { GAME_SESSION_PHASES } from "@/game/state/game-session-state";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import { HudPlate } from "./HudPlate";

const LOW_HEALTH_RATIO = 0.3;

/**
 * Kill-streak readout. The draining bar is a pure CSS animation restarted by
 * React's `key` on every kill, so it needs no per-frame updates from Phaser.
 */
export const ComboMeter = () => {
  const count = useGameUiStore((state) => state.combo.count);
  const timeoutMs = useGameUiStore((state) => state.combo.timeoutMs);

  if (!COMBO_ENABLED || count < COMBO_MIN_DISPLAY_COUNT) {
    return null;
  }

  return (
    <section
      className="combo-meter absolute right-7 top-48 flex w-48 flex-col items-end gap-1 max-md:right-4 max-md:top-56 max-md:w-36"
      key={count}
    >
      <div className="flex items-baseline gap-2 italic">
        <span className="font-mono text-5xl font-black leading-none text-amber-200 drop-shadow-[0_0_14px_rgba(255,176,32,0.85)] max-md:text-4xl">
          x{count}
        </span>
        <span className="text-sm font-black uppercase tracking-[0.28em] text-amber-300 drop-shadow-[0_0_8px_rgba(255,176,32,0.75)]">
          Combo
        </span>
      </div>
      <div className="h-1 w-full overflow-hidden rounded-full bg-amber-950/60">
        <div
          className="combo-meter__timer h-full w-full rounded-full bg-amber-300 shadow-[0_0_10px_rgba(255,176,32,0.9)]"
          style={{ "--combo-timeout": `${timeoutMs}ms` } as CSSProperties}
        />
      </div>
    </section>
  );
};

/**
 * The boss's health, top centre. It only renders while a boss is in the arena
 * and only updates when the boss is hit or changes phase.
 */
export const BossBar = () => {
  const boss = useGameUiStore((state) => state.boss);

  if (!boss) {
    return null;
  }

  return (
    <section
      aria-label="Boss status"
      className="absolute inset-x-0 top-7 flex justify-center"
    >
      <HudPlate
        anchor="start"
        fill={boss.maxHealth > 0 ? boss.health / boss.maxHealth : 0}
        label={boss.name}
        size="small"
        tone="boss"
        valueText={`${boss.health} of ${boss.maxHealth}, phase ${boss.phaseNumber} of ${boss.phaseCount}`}
      >
        <span>{boss.name}</span>
        <span className="hud-plate__spacer" />
        <span>
          Phase {boss.phaseNumber} / {boss.phaseCount}
        </span>
      </HudPlate>
    </section>
  );
};

/**
 * Dash readiness. Phaser sends one event per dash; the refill is a CSS
 * animation of the plate's fill, restarted by React's `key`. The animation is
 * held whenever the game is not running, so it stays in step with the real
 * cooldown through pauses and skill picks.
 */
export const DashMeter = () => {
  const useCount = useGameUiStore((state) => state.dash.useCount);
  const cooldownMs = useGameUiStore((state) => state.dash.cooldownMs);
  const isRunning = useGameUiStore(
    (state) => state.gameSession.phase === GAME_SESSION_PHASES.PLAYING
  );

  return (
    <div
      className="dash-meter"
      data-recharging={useCount > 0}
      key={useCount}
      style={
        {
          "--dash-cooldown": `${cooldownMs}ms`,
          "--dash-play-state": isRunning ? "running" : "paused"
        } as CSSProperties
      }
    >
      <HudPlate
        anchor="start"
        fill={1}
        label="Dash"
        size="small"
        tone="dash"
        valueText={`Dash, ${PLAYER_DASH_KEY_LABEL} key`}
      >
        <span>Dash · {PLAYER_DASH_KEY_LABEL}</span>
      </HudPlate>
    </div>
  );
};

/**
 * Red screen-edge flash when the player loses health, plus a slow pulse while
 * health is critical. Detects damage by comparing against the previous value,
 * so it needs no extra gameplay event.
 */
export const DamageVignette = () => {
  const current = useGameUiStore((state) => state.playerHealth.current);
  const max = useGameUiStore((state) => state.playerHealth.max);
  const previousHealthRef = useRef(current);
  const [hitId, setHitId] = useState(0);

  useEffect(() => {
    if (current < previousHealthRef.current) {
      setHitId((id) => id + 1);
    }

    previousHealthRef.current = current;
  }, [current]);

  const isCritical = current > 0 && current / max <= LOW_HEALTH_RATIO;

  return (
    <>
      {isCritical && <div className="low-health-vignette absolute inset-0" />}
      {hitId > 0 && <div className="damage-vignette absolute inset-0" key={hitId} />}
    </>
  );
};
