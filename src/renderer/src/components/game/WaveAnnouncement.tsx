import { type CSSProperties } from "react";
import {
  ANNOUNCEMENT_UNIT,
  BOSS_SPEED_STREAKS,
  getBossNameFontSize
} from "@/game/config/announcement-config";
import {
  ENEMY_SPRITE_DEFINITIONS,
  getEnemyDefinition,
  type EnemyTypeId
} from "@/game/config/enemy-config";
import { SCREEN_SCRIM } from "@/game/config/screen-ui-config";
import { WAVE_ANNOUNCEMENT_DURATION_MS } from "@/game/config/wave-config";
import {
  emitGameplayCommand,
  GAMEPLAY_COMMANDS
} from "@/game/events/gameplay-commands";
import { GAME_SESSION_PHASES } from "@/game/state/game-session-state";
import { useGameUiStore } from "@/game/state/use-game-ui-store";

/** A screen-high outlined number that drifts down behind the action. */
const WaveFlyover = ({ waveNumber }: { waveNumber: number }) => (
  <div className="wave-flyover">
    <span className="wave-flyover__label">Wave</span>
    <span className="wave-flyover__number">{waveNumber}</span>
  </div>
);

/**
 * A slash opens across the frozen game and the boss charges out through its
 * name. The scrim's animation lasts the whole intro, so its end is what tells
 * Phaser to carry on.
 */
const BossSlash = ({ enemyTypeId }: { enemyTypeId: EnemyTypeId }) => {
  const { name } = getEnemyDefinition(enemyTypeId);

  return (
    <>
      <div
        className="boss-scrim"
        onAnimationEnd={() => {
          emitGameplayCommand(GAMEPLAY_COMMANDS.COMPLETE_BOSS_INTRO, undefined);
        }}
        style={{ background: SCREEN_SCRIM }}
      />
      <div className="boss-slash__edge boss-slash__edge--top" />
      <div className="boss-slash__edge boss-slash__edge--bottom" />
      <div className="boss-slash">
        {BOSS_SPEED_STREAKS.map(({ topPercent, delayMs }) => (
          <div
            className="boss-slash__streak"
            key={topPercent}
            style={{ top: `${topPercent}%`, animationDelay: `${delayMs}ms` }}
          />
        ))}
        <div className="boss-slash__content">
          <div className="boss-slash__text">
            <span
              className="boss-slash__name"
              style={
                { "--boss-name-size": getBossNameFontSize(name) } as CSSProperties
              }
            >
              {name}
            </span>
          </div>
        </div>
      </div>
      {/* Its own layer: the slash clips what is inside it, and would cut the wings. */}
      <div className="boss-slash__overlay">
        <div className="boss-slash__content">
          <img
            alt=""
            className="boss-slash__art"
            src={ENEMY_SPRITE_DEFINITIONS[enemyTypeId].previewUrl}
          />
        </div>
      </div>
    </>
  );
};

/**
 * The wave or boss announcement. Phaser sends one event to show it and one to
 * hide it; the motion in between is pure CSS, restarted by React's `key`. It is
 * held while the pause menu or a popup is open.
 */
export const WaveAnnouncement = () => {
  const { id, isVisible, waveNumber, bossTypeId } = useGameUiStore(
    (state) => state.waveAnnouncement
  );
  const isRunning = useGameUiStore(
    (state) => state.gameSession.phase === GAME_SESSION_PHASES.PLAYING
  );

  if (!isVisible) {
    return null;
  }

  return (
    <section
      aria-label="Wave announcement"
      className="announcement absolute inset-0 overflow-hidden"
      data-held={!isRunning}
      key={id}
      style={
        {
          "--announcement-unit": ANNOUNCEMENT_UNIT,
          "--announcement-duration": `${WAVE_ANNOUNCEMENT_DURATION_MS}ms`
        } as CSSProperties
      }
    >
      {bossTypeId === null ? (
        <WaveFlyover waveNumber={waveNumber} />
      ) : (
        <BossSlash enemyTypeId={bossTypeId} />
      )}
    </section>
  );
};
