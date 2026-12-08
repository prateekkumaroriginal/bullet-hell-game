import type { ComponentProps, KeyboardEvent, ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Button } from "@/components/ui/button";
import {
  playUiConfirmSound,
  playUiFocusSound
} from "@/game/audio/game-audio";
import { cn } from "@/lib/utils";

// The skewed accent bar under the title is drawn with `after:` so every screen gets it for free.
const screenTitleVariants = cva(
  "flex flex-col items-center gap-4 text-center font-bold uppercase italic leading-[0.9] tracking-[0.02em] text-[var(--game-ink)] after:h-1.5 after:w-20 after:-skew-x-12 after:bg-[var(--game-accent)] after:content-['']",
  {
    variants: {
      variant: {
        default: "text-6xl max-md:text-4xl",
        main: "text-8xl max-md:text-5xl",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

const screenMenuGridVariants = cva("grid gap-2", {
  variants: {
    variant: {
      default: "w-[min(24rem,calc(100vw-3rem))]",
      main: "w-[min(22rem,calc(100vw-3rem))]",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

const SCREEN_BUTTON_SELECTOR = "[data-screen-button='true']:not(:disabled)";
const MENU_NAVIGATION_KEYS = new Set([
  "ArrowDown",
  "ArrowRight",
  "s",
  "S",
  "d",
  "D",
  "ArrowUp",
  "ArrowLeft",
  "w",
  "W",
  "a",
  "A",
]);
const FORWARD_MENU_NAVIGATION_KEYS = new Set([
  "ArrowDown",
  "ArrowRight",
  "s",
  "S",
  "d",
  "D",
]);
const FIRST_BUTTON_INDEX = 0;
const MISSING_FOCUSED_BUTTON_INDEX = -1;
const NEXT_BUTTON_STEP = 1;

export const ScreenTitle = ({
  children,
  className,
  variant,
}: {
  children: ReactNode;
  className?: string;
} & VariantProps<typeof screenTitleVariants>) => (
  <h1 className={cn(screenTitleVariants({ variant }), className)}>{children}</h1>
);

export const ScreenCenter = ({ children }: { children: ReactNode }) => (
  <section
    className="relative z-10 grid h-full place-items-center px-6 py-10"
    onKeyDown={handleScreenNavigationKeyDown}
  >
    <div className="flex flex-col items-center">{children}</div>
  </section>
);

/** Full-bleed screen with free layout, keeping the shared keyboard menu navigation. */
export const ScreenFrame = ({
  children,
  className
}: {
  children: ReactNode;
  className?: string;
}) => (
  <section
    className={cn("relative z-10 h-full", className)}
    onKeyDown={handleScreenNavigationKeyDown}
  >
    {children}
  </section>
);

export const ScreenMenuGrid = ({
  children,
  className,
  variant,
}: {
  children: ReactNode;
  className?: string;
} & VariantProps<typeof screenMenuGridVariants>) => (
  <div className={cn(screenMenuGridVariants({ variant }), className)}>
    {children}
  </div>
);

export const ScreenButton = ({
  children,
  className,
  onClick,
  onMouseEnter,
  ...props
}: ComponentProps<typeof Button>) => (
  <Button
    {...props}
    className={cn(className)}
    data-screen-button="true"
    onClick={(event) => {
      playUiConfirmSound();
      onClick?.(event);
    }}
    onMouseEnter={(event) => {
      // Tick only when the highlight actually moves, not on every re-entry.
      if (document.activeElement !== event.currentTarget) {
        playUiFocusSound();
      }

      event.currentTarget.focus();
      onMouseEnter?.(event);
    }}
    size="screen"
    variant="screen"
  >
    {children}
  </Button>
);

export const StageDivider = ({ label }: { label: string }) => (
  <div className="flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.3em] text-zinc-400">
    <span className="h-px w-10 bg-zinc-700" />
    <span>{label}</span>
    <span className="h-px w-10 bg-zinc-700" />
  </div>
);

function handleScreenNavigationKeyDown(
  event: KeyboardEvent<HTMLElement>,
): void {
  if (!MENU_NAVIGATION_KEYS.has(event.key)) {
    return;
  }

  const buttons = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>(
      SCREEN_BUTTON_SELECTOR,
    ),
  );

  if (buttons.length === 0) {
    return;
  }

  event.preventDefault();

  const focusedButtonIndex = buttons.indexOf(
    document.activeElement as HTMLButtonElement,
  );
  const startingButtonIndex =
    focusedButtonIndex === MISSING_FOCUSED_BUTTON_INDEX
      ? FIRST_BUTTON_INDEX
      : focusedButtonIndex;
  const direction = FORWARD_MENU_NAVIGATION_KEYS.has(event.key)
    ? NEXT_BUTTON_STEP
    : -NEXT_BUTTON_STEP;
  const nextButtonIndex =
    (startingButtonIndex + direction + buttons.length) % buttons.length;

  buttons[nextButtonIndex]?.focus();
  playUiFocusSound();
}
