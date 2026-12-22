import { Check, Lock } from "lucide-react";
import { useRef, useState } from "react";
import { playUiConfirmSound } from "@/game/audio/game-audio";
import { ENEMY_SPRITE_DEFINITIONS, getEnemyDefinition, isBossEnemyType } from "@/game/config/enemy-config";
import { getStageDefinition, type LevelDefinition, STAGE_DEFINITIONS } from "@/game/config/stage-config";
import { HIDDEN_TEXT, LEVEL_MAP, STAGE_ART, STAGE_MAP } from "@/game/config/stage-select-config";
import { GAME_SESSION_PHASES } from "@/game/state/game-session-state";
import { isBossRevealed, isLevelCleared, isLevelPlayed, isLevelUnlocked } from "@/game/state/stage-progress";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import {
  focusMovingStop,
  focusStop,
  MapFrame,
  mapNumber,
  type MapStyle,
  refuseLockedStop,
  Route
} from "./orbit/MapFrame";
import { StagePlanet } from "./orbit/StagePlanet";
import { levelLayout } from "./orbit/stage-map";
import { startLevel } from "./screen-actions";
import "./orbit/level-select.css";

function getBoss(level: LevelDefinition) {
  for (const wave of level.waves) {
    const spawn = wave.spawns.find(({ enemyTypeId }) => isBossEnemyType(enemyTypeId));
    if (spawn) return getEnemyDefinition(spawn.enemyTypeId);
  }
}

export const LevelSelectScreen = () => {
  const stage = getStageDefinition(useGameUiStore(state => state.levelSelectStageId));
  const progress = useGameUiStore(state => state.stageProgress);
  const cleared = progress.clearedLevelIds;
  const setPhase = useGameUiStore(state => state.setGameSessionPhase);
  const frontier = stage.levels.findIndex(level => !isLevelCleared(level, cleared));
  const next = Math.max(0, frontier);
  const [active, setActive] = useState(next);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const shake = useRef<Animation | null>(null);
  const layout = levelLayout(stage.levels.length);
  const art = STAGE_ART[stage.id];
  const planet = art.ringed ? LEVEL_MAP.ringedPlanet : LEVEL_MAP.planet;

  const pick = (level: LevelDefinition, button: HTMLButtonElement) => {
    const state = useGameUiStore.getState();
    if (state.gameSession.phase !== GAME_SESSION_PHASES.LEVEL_SELECT) return;
    if (!isLevelUnlocked(level, state.stageProgress.clearedLevelIds)) {
      shake.current?.cancel();
      shake.current = refuseLockedStop(button);
      return;
    }
    playUiConfirmSound();
    startLevel(level.id);
  };

  return (
    <MapFrame
      screen={GAME_SESSION_PHASES.LEVEL_SELECT}
      heading={
        <h1 className="level-map__stage">
          <span className="stage-map__number">{mapNumber(stage.order)}</span>
          <span className="stage-map__name">{stage.name}</span>
        </h1>
      }
      back="STAGE SELECT"
      onBack={() => setPhase(GAME_SESSION_PHASES.STAGE_SELECT)}
      stageIndex={STAGE_DEFINITIONS.indexOf(stage)}
      onStep={direction => focusStop(buttons.current[active + direction])}
      style={{ "--accent": art.accent }}
    >
      <div
        className="level-map__planet"
        data-flight-planet
        style={{
          left: `${planet.x}cqw`,
          top: `${planet.y}cqw`,
          "--diameter": `${planet.diameter}cqw`
        } as MapStyle}
      >
        <StagePlanet
          stageId={stage.id}
          height={`${planet.diameter * art.imageScale}cqw`}
          tilt={art.tilt}
        />
      </div>
      <Route layout={layout} frontier={frontier} />
      {stage.levels.map((level, index) => {
        const selected = index === active;
        const unlocked = isLevelUnlocked(level, cleared);
        const complete = isLevelCleared(level, cleared);
        const boss = level.isBossLevel ? getBoss(level) : undefined;
        const { x, y } = layout.position(index);
        const name = `Level ${mapNumber(level.number)}`;
        const revealed = boss
          ? isBossRevealed(level, boss.id, progress)
          : isLevelPlayed(level, progress);
        const detail = boss ? `Boss · ${boss.name}` : `${level.waves.length} waves`;
        const spoken = revealed ? detail : boss ? "Undiscovered boss" : "Not played yet";
        const status = complete ? ", cleared" : unlocked ? "" : ", locked";
        const style: MapStyle = {
          left: `${x}cqw`,
          top: `${y}cqw`,
          "--delay": `${index * STAGE_MAP.entryStaggerMs}ms`
        };

        return (
          <button
            key={level.id}
            type="button"
            ref={node => { buttons.current[index] = node; }}
            autoFocus={index === next}
            data-screen-button="true"
            data-level={level.id}
            data-boss={level.isBossLevel}
            aria-label={`${name}, ${spoken}${status}`}
            aria-disabled={!unlocked}
            aria-current={selected}
            className="level-map__stop"
            tabIndex={selected ? 0 : -1}
            style={style}
            onFocus={() => setActive(index)}
            onBlur={() => shake.current?.cancel()}
            onPointerMove={focusMovingStop}
            onClick={event => pick(level, event.currentTarget)}
          >
            {boss && (
              <span className="level-map__boss" data-hidden={!revealed}>
                <img alt="" src={ENEMY_SPRITE_DEFINITIONS[boss.id].previewUrl} draggable={false} />
              </span>
            )}
            <span className="level-map__node">
              {complete ? <Check /> : !unlocked ? <Lock /> : <i />}
            </span>
            <span className="stage-map__label">
              <span className="stage-map__plate">
                <span className="stage-map__name">{name}</span>
              </span>
              <span className="level-map__detail">{revealed ? detail : HIDDEN_TEXT}</span>
            </span>
          </button>
        );
      })}
    </MapFrame>
  );
};
