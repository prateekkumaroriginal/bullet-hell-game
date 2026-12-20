import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { playUiConfirmSound, playUiFocusSound } from "@/game/audio/game-audio";
import { STAGE_DEFINITIONS as stages, type StageDefinition } from "@/game/config/stage-config";
import { STAGE_ART, STAGE_MAP as map, STAGE_SKY } from "@/game/config/stage-select-config";
import { loadProfileSave } from "@/game/save/profile-save-service";
import { GAME_SESSION_PHASES } from "@/game/state/game-session-state";
import {
  getClearedLevelCount,
  isStageCompleted,
  isStageUnlocked
} from "@/game/state/stage-progress";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import { focusHoveredItem, ScreenButton, ScreenFrame, ScreenTitle } from "./ScreenPrimitives";
import { pageStart, stageLayout } from "./orbit/stage-map";
import "./orbit/stage-select.css";

const last = stages.length - 1;
const paged = stages.length > map.capacity;
const formatNumber = (stage: StageDefinition) => String(stage.order).padStart(map.digits, "0");
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type MapStyle = CSSProperties & Record<`--${string}`, string | number>;

function Route({
  layout,
  frontier
}: {
  layout: ReturnType<typeof stageLayout>;
  frontier: number;
}) {
  const cut = layout.progressEnd(frontier);
  const viewBox = `0 0 ${map.width} ${map.width / map.aspect}`;

  return (
    <svg className="stage-map__route" viewBox={viewBox} aria-hidden="true">
      <defs>
        <clipPath id="stage-map-progress">
          <rect
            x={layout.left}
            width={layout.right - layout.left}
            height="100%"
            style={{ transform: `translateX(${cut - layout.right}%)` }}
          />
        </clipPath>
      </defs>
      <path className="stage-map__ahead" d={layout.path} />
      <g clipPath="url(#stage-map-progress)">
        <path className="stage-map__trail" d={layout.path} />
        <path className="stage-map__flown" d={layout.path} />
      </g>
      {layout.markers.map(({ x, y, index }) => (
        <circle
          key={index}
          cx={x}
          cy={y}
          data-cleared={frontier < 0 || index < frontier}
        />
      ))}
    </svg>
  );
}

export const StageSelectScreen = () => {
  const cleared = useGameUiStore((state) => state.stageProgress.clearedLevelIds);
  const setCleared = useGameUiStore((state) => state.setClearedLevelIds);
  const previous = useGameUiStore((state) => state.levelSelectStageId);
  const setPhase = useGameUiStore((state) => state.setGameSessionPhase);
  const [active, setActive] = useState(() => Math.max(0, stages.findIndex(s => s.id === previous)));
  const [start, setStart] = useState(() => pageStart(active, stages.length));
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const wheelUntil = useRef(0);
  const feedback = useRef<Animation | null>(null);
  const frontier = stages.findIndex(stage => !isStageCompleted(stage, cleared));
  const layout = stageLayout(stages.length, active, start);
  const pan = map.half - active / Math.max(1, last);

  useEffect(() => {
    let mounted = true;
    void loadProfileSave().then(result => {
      if (mounted && result.ok) setCleared(result.save.clearedStageIds);
    });
    return () => {
      mounted = false;
      feedback.current?.cancel();
    };
  }, [setCleared]);

  const focusStage = (index: number) => {
    const button = buttons.current[index];
    if (!button || document.activeElement === button) return;
    button.focus({ preventScroll: true });
    playUiFocusSound();
  };

  const pick = (stage: StageDefinition, button: HTMLButtonElement) => {
    const state = useGameUiStore.getState();
    if (!isStageUnlocked(stage, state.stageProgress.clearedLevelIds)) {
      feedback.current?.cancel();
      if (!reducedMotion()) {
        feedback.current = button.animate(
          ["0", `-${map.shake}`, map.shake, `-${map.shake}`, map.shake, "0"].map(translate => ({ translate })),
          map.refusalMs
        );
      }
      return;
    }
    if (feedback.current?.playState === "running") return;
    playUiConfirmSound();
    const open = () => {
      const current = useGameUiStore.getState();
      if (
        current.gameSession.phase === GAME_SESSION_PHASES.STAGE_SELECT &&
        isStageUnlocked(stage, current.stageProgress.clearedLevelIds)
      ) {
        current.openLevelSelect(stage.id);
      }
    };
    if (reducedMotion()) {
      open();
      return;
    }
    const pulse = button.animate([{ scale: 1 }, { scale: map.pickScale, opacity: map.pickOpacity }], {
      duration: map.pickMs,
      easing: "ease-in"
    });
    feedback.current = pulse;
    pulse.onfinish = () => {
      if (feedback.current === pulse) open();
    };
  };

  return (
    <ScreenFrame className="stage-select-map">
      <div
        className="stage-map__sky"
        style={{
          backgroundImage: `url(${STAGE_SKY})`,
          transform: `translate(${pan * map.skyPanX}cqw, ${pan * map.skyPanY}cqh)`
        }}
      />
      <div
        className="stage-map"
        style={{ aspectRatio: map.aspect, width: `min(100cqw, ${map.aspect * map.width}cqh)` }}
        onMouseDown={event => {
          if (!(event.target as Element).closest("button")) event.preventDefault();
        }}
        onWheel={event => {
          const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
          const now = performance.now();
          if (event.ctrlKey || Math.abs(delta) < map.wheelThreshold || now < wheelUntil.current) return;
          wheelUntil.current = now + map.wheelIntervalMs;
          focusStage(active + Math.sign(delta));
        }}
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
          const status = complete ? ", completed" : unlocked ? "" : ", locked";
          const art = STAGE_ART[stage.id];
          const disc = art.ringed ? map.ringedDisc : map.disc;
          const { x, y } = layout.position(index);
          const size = selected ? disc.active : disc.idle;
          const style: MapStyle = {
            "--accent": art.accent,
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
              aria-label={`${stage.name}, ${count} of ${total} levels cleared${status}`}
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
              onPointerMove={event => {
                if (!event.buttons && (event.movementX || event.movementY)) focusHoveredItem(event);
              }}
              onClick={event => pick(stage, event.currentTarget)}
            >
              {visible && (
                <>
                  <span className="stage-map__planet">
                    <img alt="" src={art.planet} draggable={false} />
                  </span>
                  <span className="stage-map__label">
                    <span className="stage-map__plate">
                      <span className="stage-map__number">{formatNumber(stage)}</span>
                      <span className="stage-map__name">{stage.name}</span>
                    </span>
                    <span className="stage-map__info">
                      <span className="stage-map__bars">
                        {stage.levels.map((level, i) => (
                          <i key={level.id} data-cleared={i < count} data-next={unlocked && i === count} />
                        ))}
                      </span>
                      <span className="stage-map__score">
                        {count}/{total}
                        {complete && <Check />}
                        {!unlocked && <Lock />}
                      </span>
                    </span>
                  </span>
                </>
              )}
            </button>
          );
        })}
        <header className="stage-map__header">
          <ScreenTitle>STAGE SELECT</ScreenTitle>
          <ScreenButton onClick={() => setPhase(GAME_SESSION_PHASES.IDLE)}>
            MAIN MENU
          </ScreenButton>
        </header>
        {paged && (
          <nav aria-label="Stage shortcuts" className="stage-map__index">
            <button aria-label="Previous stage" disabled={!active} onClick={() => focusStage(active - 1)}>
              <ChevronLeft />
            </button>
            {stages.map((stage, i) => (
              <button
                key={stage.id}
                aria-label={`Focus ${stage.name}`}
                aria-current={i === active}
                onClick={() => focusStage(i)}
                style={{ "--accent": STAGE_ART[stage.id].accent } as MapStyle}
              >
                {formatNumber(stage)}
              </button>
            ))}
            <button aria-label="Next stage" disabled={active === last} onClick={() => focusStage(active + 1)}>
              <ChevronRight />
            </button>
          </nav>
        )}
      </div>
    </ScreenFrame>
  );
};
