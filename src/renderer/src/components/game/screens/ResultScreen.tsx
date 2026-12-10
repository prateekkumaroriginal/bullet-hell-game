import { RotateCcw } from "lucide-react";
import {
  type CSSProperties,
  Fragment,
  type ReactNode,
  useEffect,
  useRef
} from "react";
import { playStatTickSound } from "@/game/audio/game-audio";
import {
  type ResultStat,
  type ResultStats
} from "@/game/config/screen-ui-config";
import {
  RESULT_SCREEN,
  type ResultTone
} from "@/game/config/session-outro-config";
import {
  emitGameplayCommand,
  GAMEPLAY_COMMANDS
} from "@/game/events/gameplay-commands";
import { cn } from "@/lib/utils";
import { ResultEmblem } from "./ResultEmblem";
import { ScreenButton, ScreenFrame } from "./ScreenPrimitives";

const REDUCED_MOTION_MEDIA_QUERY = "(prefers-reduced-motion: reduce)";
const COUNT_UP_EASING_POWER = 3;
/** The track holds the repeated title twice so its scroll can loop seamlessly. */
const TICKER_TRACK_HALVES = 2;

const TICKER_UNIT_KEYS = Array.from(
  { length: RESULT_SCREEN.TICKER_REPEAT_COUNT * TICKER_TRACK_HALVES },
  (_, unitIndex) => unitIndex
);

type ResultScreenProps = {
  actions?: ReactNode;
  stats: ResultStats;
  title: string;
  tone: ResultTone;
};

type ResultValueProps = {
  className?: string;
  /** The number counts up from zero starting this long after mount. */
  countUpDelayMs: number;
  stat: ResultStat;
};

/** CSS reads each part's entrance delay from this variable. */
const getDelayStyle = (delayMs: number): CSSProperties =>
  ({ "--result-delay": `${delayMs}ms` }) as CSSProperties;

/**
 * One stat value. While counting up it writes the text straight to the DOM
 * each frame instead of using React state, so a tally never re-renders the
 * whole screen 60 times a second. It ticks as it climbs.
 */
const ResultValue = ({ className, countUpDelayMs, stat }: ResultValueProps) => {
  const valueRef = useRef<HTMLSpanElement>(null);
  // The formatter is a new function every render; a ref keeps the effect from
  // restarting the count each time the screen re-renders.
  const formatRef = useRef(stat.format);

  formatRef.current = stat.format;

  useEffect(() => {
    const element = valueRef.current;

    if (!element || window.matchMedia(REDUCED_MOTION_MEDIA_QUERY).matches) {
      return;
    }

    const startAtMs = performance.now() + countUpDelayMs;
    let frameId = 0;
    let shownText = formatRef.current(0);

    element.textContent = shownText;

    const tick = (nowMs: number) => {
      const progress = Math.min(
        1,
        Math.max(0, (nowMs - startAtMs) / RESULT_SCREEN.COUNT_UP_MS)
      );
      // Ease-out: the number races up, then settles on the final value.
      const eased = 1 - Math.pow(1 - progress, COUNT_UP_EASING_POWER);

      const nextText = formatRef.current(Math.round(stat.value * eased));

      // Touch the DOM and tick only when the visible number actually changes.
      if (nextText !== shownText) {
        shownText = nextText;
        element.textContent = nextText;
        playStatTickSound(progress);
      }

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [countUpDelayMs, stat.value]);

  return (
    <span className={cn("tabular-nums", className)} ref={valueRef}>
      {stat.format(stat.value)}
    </span>
  );
};

export const ResultScreen = ({
  actions,
  stats,
  title,
  tone
}: ResultScreenProps) => {
  const heroDelayMs = RESULT_SCREEN.HERO_DELAY_MS[tone];
  // The stats take turns: the big one first, then each small one.
  const firstSideStatDelayMs = heroDelayMs + RESULT_SCREEN.STAT_TURN_MS;
  const actionsDelayMs =
    firstSideStatDelayMs +
    stats.side.length * RESULT_SCREEN.STAT_TURN_MS +
    RESULT_SCREEN.ACTIONS_DELAY_MS;
  const screenStyle = {
    "--result-ticker-enter": `${RESULT_SCREEN.TICKER_ENTER_MS[tone]}ms`,
    "--result-ticker-loop": `${
      RESULT_SCREEN.TICKER_MS_PER_REPEAT[tone] *
      RESULT_SCREEN.TICKER_REPEAT_COUNT
    }ms`
  } as CSSProperties;

  return (
    <ScreenFrame>
      <div
        className="result-screen relative flex h-full flex-col items-center justify-center gap-8 px-6 pb-10"
        data-tone={tone}
        style={screenStyle}
      >
        {/* The band repeats the title for show; this one is for screen readers. */}
        <h1 className="sr-only">{title}</h1>
        <div aria-hidden="true" className="result-ticker">
          <div className="result-ticker__track">
            {TICKER_UNIT_KEYS.map((unitKey) => (
              <Fragment key={unitKey}>
                <span className="result-ticker__title">{title}</span>
                <ResultEmblem className="result-ticker__emblem" tone={tone} />
              </Fragment>
            ))}
          </div>
        </div>
        <div
          className="result-hero flex flex-col items-center gap-2"
          style={getDelayStyle(heroDelayMs)}
        >
          <ResultValue
            className="result-hero__value text-[var(--game-ink)]"
            countUpDelayMs={heroDelayMs + RESULT_SCREEN.COUNT_UP_DELAY_MS}
            stat={stats.hero}
          />
        </div>
        <div className="flex flex-wrap justify-center gap-x-16 gap-y-4">
          {stats.side.map((stat, statIndex) => {
            const statDelayMs =
              firstSideStatDelayMs +
              statIndex * RESULT_SCREEN.STAT_TURN_MS;

            return (
              <div
                className="result-side__stat flex flex-col items-center gap-1"
                key={stat.label}
                style={getDelayStyle(statDelayMs)}
              >
                <ResultValue
                  className="text-3xl leading-none font-bold italic text-[var(--game-ink)]"
                  countUpDelayMs={statDelayMs + RESULT_SCREEN.COUNT_UP_DELAY_MS}
                  stat={stat}
                />
                <span className="text-sm font-semibold tracking-[0.2em] text-zinc-400">
                  {stat.label}
                </span>
              </div>
            );
          })}
        </div>
        <div
          className="result-actions flex flex-wrap justify-center gap-3"
          style={getDelayStyle(actionsDelayMs)}
        >
          {actions ?? (
            <>
              <ScreenButton
                autoFocus
                className="gap-3"
                onClick={() => {
                  emitGameplayCommand(GAMEPLAY_COMMANDS.RESTART_GAME, undefined);
                }}
              >
                <RotateCcw className="size-5" />
                RESTART
              </ScreenButton>
              <ScreenButton
                onClick={() => {
                  emitGameplayCommand(GAMEPLAY_COMMANDS.RETURN_TO_MENU, undefined);
                }}
              >
                MAIN MENU
              </ScreenButton>
            </>
          )}
        </div>
      </div>
    </ScreenFrame>
  );
};
