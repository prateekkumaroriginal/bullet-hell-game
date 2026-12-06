import { RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { cva } from "class-variance-authority";
import {
  emitGameplayCommand,
  GAMEPLAY_COMMANDS
} from "@/game/events/gameplay-commands";
import {
  ScreenButton,
  ScreenCenter,
  ScreenTitle
} from "./ScreenPrimitives";

export type ResultScreenTone = "danger" | "success";

const resultIconVariants = cva("grid place-items-center", {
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
  stats: readonly (readonly [string, string])[];
  title: string;
  tone: ResultScreenTone;
};

export const ResultScreen = ({
  actions,
  icon,
  stats,
  title,
  tone
}: ResultScreenProps) => (
  <ScreenCenter>
    <div className="flex flex-col items-center gap-6">
      <ScreenTitle>{title}</ScreenTitle>
      <div className={resultIconVariants({ tone })}>{icon}</div>
      <div className="game-panel flex w-[min(30rem,calc(100vw-3rem))] flex-col px-6 py-2">
        {stats.map(([label, value]) => (
          <div
            className="flex items-center justify-between gap-8 border-b border-white/5 py-3 last:border-b-0"
            key={label}
          >
            <span className="text-sm font-semibold tracking-[0.2em] text-zinc-400">
              {label}
            </span>
            <span className="text-right text-2xl font-bold italic tabular-nums text-[var(--game-ink)]">
              {value}
            </span>
          </div>
        ))}
      </div>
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
  </ScreenCenter>
);
