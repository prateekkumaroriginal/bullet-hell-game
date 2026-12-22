import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { playUiConfirmSound } from "@/game/audio/game-audio";
import { STAGE_DEFINITIONS as stages, type StageDefinition } from "@/game/config/stage-config";
import { HIDDEN_ACCENT, HIDDEN_TEXT, STAGE_ART, STAGE_MAP as map } from "@/game/config/stage-select-config";
import { loadProfileSave } from "@/game/save/profile-save-service";
import { GAME_SESSION_PHASES } from "@/game/state/game-session-state";
import {
  getClearedLevelCount,
  isStageCompleted,
  isStageUnlocked
} from "@/game/state/stage-progress";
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
import { PlanetSilhouette, StagePlanet } from "./orbit/StagePlanet";
import { pageStart, stageLayout } from "./orbit/stage-map";
import { ScreenTitle } from "./ScreenPrimitives";

const last = stages.length - 1;
const paged = stages.length > map.capacity;

export const StageSelectScreen = () => {
  const cleared = useGameUiStore((state) => state.stageProgress.clearedLevelIds);
  const setProgress = useGameUiStore((state) => state.setStageProgress);
  const previous = useGameUiStore((state) => state.levelSelectStageId);
  const setPhase = useGameUiStore((state) => state.setGameSessionPhase);
  const [active, setActive] = useState(() => Math.max(0, stages.findIndex(s => s.id === previous)));
  const [start, setStart] = useState(() => pageStart(active, stages.length));
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const feedback = useRef<Animation | null>(null);
  const frontier = stages.findIndex(stage => !isStageCompleted(stage, cleared));
  const layout = stageLayout(stages.length, active, start);

  useEffect(() => {
    let mounted = true;
    void loadProfileSave().then(result => {
      if (mounted && result.ok) setProgress(result.save);
    });
    return () => {
      mounted = false;
      feedback.current?.cancel();
    };
  }, [setProgress]);

  const focusStage = (index: number) => focusStop(buttons.current[index]);

  const pick = (stage: StageDefinition, button: HTMLButtonElement) => {
    const state = useGameUiStore.getState();
    if (state.gameSession.phase !== GAME_SESSION_PHASES.STAGE_SELECT) return;
    if (!isStageUnlocked(stage, state.stageProgress.clearedLevelIds)) {
      feedback.current?.cancel();
      feedback.current = refuseLockedStop(button);
      return;
    }
    playUiConfirmSound();
    state.openLevelSelect(stage.id);
  };

  return (
    <MapFrame
      screen={GAME_SESSION_PHASES.STAGE_SELECT}
      heading={<ScreenTitle>STAGE SELECT</ScreenTitle>}
      back="MAIN MENU"
      onBack={() => setPhase(GAME_SESSION_PHASES.IDLE)}
      stageIndex={active}
      onStep={direction => focusStage(active + direction)}
    >
      <Route layout={layout} frontier={frontier} />
      {/* Keep off-page buttons in ScreenFrame's focus order. Only the
          current page needs planet images and visible labels. */}
      {stages.map((stage, index) => {
        const selected = index === active;
        const visible = index >= start && index < start + map.capacity;
        const unlocked = isStageUnlocked(stage, cleared);
        const complete = isStageCompleted(stage, cleared);
        const count = getClearedLevelCount(stage, cleared);
        const total = stage.levels.length;
        const art = STAGE_ART[stage.id];
        const disc = art.ringed ? map.ringedDisc : map.disc;
        const { x, y } = layout.position(index);
        const size = selected ? disc.active : disc.idle;
        const style: MapStyle = {
          "--accent": unlocked ? art.accent : HIDDEN_ACCENT,
          "--diameter": `${disc.active * art.imageScale}cqw`,
          "--tilt": `${art.tilt}deg`,
          "--zoom": size / disc.active,
          "--drop": `${size * map.half + map.labelOffset}cqw`,
          "--delay": `${(index - start) * map.entryStaggerMs}ms`,
          transform: `translate(${x}cqw, ${y}cqw)`
        };
        return (
          <button
            key={stage.id}
            type="button"
            ref={node => { buttons.current[index] = node; }}
            autoFocus={stage.id === previous}
            data-screen-button="true"
            data-stage={stage.id}
            aria-label={unlocked
              ? `${stage.name}, ${count} of ${total} levels cleared${complete ? ", completed" : ""}`
              : `Stage ${stage.order}, undiscovered, locked`}
            aria-disabled={!unlocked}
            aria-current={selected}
            className={visible ? "stage-map__stop" : "sr-only pointer-events-none"}
            tabIndex={selected ? 0 : -1}
            style={visible ? style : undefined}
            onFocus={() => {
              setActive(index);
              setStart(current => pageStart(index, stages.length, current));
            }}
            onBlur={() => {
              feedback.current?.cancel();
              feedback.current = null;
            }}
            onPointerMove={focusMovingStop}
            onClick={event => pick(stage, event.currentTarget)}
          >
            {visible && (
              <>
                <span className="stage-map__planet" data-flight-planet={selected || undefined}>
                  {unlocked
                    ? <StagePlanet stageId={stage.id} />
                    : <PlanetSilhouette stageId={stage.id} />}
                </span>
                <span className="stage-map__label">
                  <span className="stage-map__plate">
                    {unlocked && <span className="stage-map__number">{mapNumber(stage.order)}</span>}
                    <span className="stage-map__name">{unlocked ? stage.name : HIDDEN_TEXT}</span>
                  </span>
                  <span className="stage-map__info">
                    {unlocked && (
                      <span className="stage-map__bars">
                        {stage.levels.map((level, i) => (
                          <i key={level.id} data-cleared={i < count} data-next={i === count} />
                        ))}
                      </span>
                    )}
                    <span className="stage-map__score">
                      {unlocked ? `${count}/${total}` : <Lock />}
                      {complete && <Check />}
                    </span>
                  </span>
                </span>
              </>
            )}
          </button>
        );
      })}
      {paged && (
        <nav aria-label="Stage shortcuts" className="stage-map__index">
          <button aria-label="Previous stage" disabled={!active} onClick={() => focusStage(active - 1)}>
            <ChevronLeft />
          </button>
          {stages.map((stage, i) => {
            const unlocked = isStageUnlocked(stage, cleared);
            return (
              <button
                key={stage.id}
                aria-label={`Focus ${unlocked ? stage.name : `stage ${stage.order}`}`}
                aria-current={i === active}
                onClick={() => focusStage(i)}
                style={{ "--accent": unlocked ? STAGE_ART[stage.id].accent : HIDDEN_ACCENT } as MapStyle}
              >
                {mapNumber(stage.order)}
              </button>
            );
          })}
          <button aria-label="Next stage" disabled={active === last} onClick={() => focusStage(active + 1)}>
            <ChevronRight />
          </button>
        </nav>
      )}
    </MapFrame>
  );
};
