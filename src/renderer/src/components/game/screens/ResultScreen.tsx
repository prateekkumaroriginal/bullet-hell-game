import { RotateCcw } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useRef } from "react";
import { cva } from "class-variance-authority";
import { type ResultStat } from "@/game/config/screen-ui-config";
import { RESULT_SCREEN } from "@/game/config/session-outro-config";
import {
  emitGameplayCommand,
  GAMEPLAY_COMMANDS
} from "@/game/events/gameplay-commands";
import { cn } from "@/lib/utils";
import {
  ScreenButton,
  ScreenCenter,
  ScreenTitle
} from "./ScreenPrimitives";

export type ResultScreenTone = "danger" | "success";

const REDUCED_MOTION_MEDIA_QUERY = "(prefers-reduced-motion: reduce)";
const COUNT_UP_EASING_POWER = 3;

const resultIconVariants = cva("result-icon grid place-items-center", {
  variants: {
    tone: {
      danger:
        "text-rose-400",
      success:
        "text-[var(--game-accent)]"
    }
  }
});

type ResultScreenProps = {
  actions?: ReactNode;
  icon: ReactNode;
  /** Count each stat up from zero, one row at a time, instead of just showing it. */
  isTallied?: boolean;
  stats: readonly ResultStat[];
  title: string;
  tone: ResultScreenTone;
};

type ResultValueProps = {
  /** When set, the number counts up from zero starting this long after mount. */
  countUpDelayMs: number | null;
  stat: ResultStat;
};

/**
 * One stat value. While counting up it writes the text straight to the DOM
 * each frame instead of using React state, so a tally never re-renders the
 * whole screen 60 times a second.
 */
const ResultValue = ({ countUpDelayMs, stat }: ResultValueProps) => {
  const valueRef = useRef<HTMLSpanElement>(null);
  // The formatter is a new function every render; a ref keeps the effect from
  // restarting the count each time the screen re-renders.
  const formatRef = useRef(stat.format);

  formatRef.current = stat.format;

  useEffect(() => {
    const element = valueRef.current;

    if (
      !element ||
      countUpDelayMs === null ||
      window.matchMedia(REDUCED_MOTION_MEDIA_QUERY).matches
    ) {
      return;
    }

    const startAtMs = performance.now() + countUpDelayMs;
    let frameId = 0;

    element.textContent = formatRef.current(0);

    const tick = (nowMs: number) => {
      const progress = Math.min(
        1,
        Math.max(0, (nowMs - startAtMs) / RESULT_SCREEN.COUNT_UP_MS)
      );
      // Ease-out: the number races up, then settles on the final value.
      const eased = 1 - Math.pow(1 - progress, COUNT_UP_EASING_POWER);

      element.textContent = formatRef.current(Math.round(stat.value * eased));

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
    <span
      className="result-row__value inline-block text-right text-2xl font-bold italic tabular-nums text-[var(--game-ink)]"
      data-tallied={countUpDelayMs !== null}
      ref={valueRef}
    >
      {stat.format(stat.value)}
    </span>
  );
};

export const ResultScreen = ({
  actions,
  icon,
  isTallied = false,
  stats,
  title,
  tone
}: ResultScreenProps) => {
  const rowStaggerMs = isTallied
    ? RESULT_SCREEN.TALLY_ROW_STAGGER_MS
    : RESULT_SCREEN.ROW_STAGGER_MS;
  const actionsDelayMs =
    RESULT_SCREEN.FIRST_ROW_DELAY_MS +
    stats.length * rowStaggerMs +
    RESULT_SCREEN.ACTIONS_DELAY_MS;
  // The CSS entrance animations read their timing from these variables.
  const screenStyle = {
    "--result-first-row": `${RESULT_SCREEN.FIRST_ROW_DELAY_MS}ms`,
    "--result-row-stagger": `${rowStaggerMs}ms`,
    "--result-count-delay": `${RESULT_SCREEN.COUNT_UP_DELAY_MS}ms`,
    "--result-actions-delay": `${actionsDelayMs}ms`
  } as CSSProperties;

  return (
    <ScreenCenter>
      <div
        className="result-screen flex flex-col items-center gap-6"
        data-tone={tone}
        style={screenStyle}
      >
        <ScreenTitle
          className={cn(
            "result-title",
            tone === "danger" && "after:bg-rose-400"
          )}
        >
          {title}
        </ScreenTitle>
        <div className={resultIconVariants({ tone })}>{icon}</div>
        <div className="result-panel game-panel flex w-[min(30rem,calc(100vw-3rem))] flex-col px-6 py-2">
          {stats.map((stat, statIndex) => (
            <div
              className="result-row flex items-center justify-between gap-8 border-b border-white/5 py-3 last:border-b-0"
              key={stat.label}
              style={{ "--result-row": statIndex } as CSSProperties}
            >
              <span className="text-sm font-semibold tracking-[0.2em] text-zinc-400">
                {stat.label}
              </span>
              <ResultValue
                countUpDelayMs={
                  isTallied
                    ? RESULT_SCREEN.FIRST_ROW_DELAY_MS +
                      statIndex * rowStaggerMs +
                      RESULT_SCREEN.COUNT_UP_DELAY_MS
                    : null
                }
                stat={stat}
              />
            </div>
          ))}
        </div>
        <div className="result-actions flex flex-col items-center">
          {actions ?? (
            <div className="grid w-[min(30rem,calc(100vw-3rem))] grid-cols-2 gap-3 max-md:grid-cols-1">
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
            </div>
          )}
        </div>
      </div>
    </ScreenCenter>
  );
};
