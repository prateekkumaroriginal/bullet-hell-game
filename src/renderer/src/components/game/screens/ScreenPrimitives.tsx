import {
  useEffect,
  useRef,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode
} from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Button } from "@/components/ui/button";
import { playUiConfirmSound, playUiFocusSound } from "@/game/audio/game-audio";
import { cn } from "@/lib/utils";

const screenMenuGridVariants = cva("grid gap-2", {
  variants: {
    variant: {
      default: "w-[min(24rem,calc(100vw-3rem))]",
      main: "w-[min(22rem,calc(100vw-3rem))]"
    }
  },
  defaultVariants: {
    variant: "default"
  }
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
  "A"
]);
const FORWARD_MENU_NAVIGATION_KEYS = new Set(["ArrowDown", "ArrowRight", "s", "S", "d", "D"]);
const FIRST_BUTTON_INDEX = 0;
const MISSING_FOCUSED_BUTTON_INDEX = -1;
const NEXT_BUTTON_STEP = 1;

export const ScreenTitle = ({
  children,
  className
}: {
  children: ReactNode;
  className?: string;
}) => (
  <h1 className={cn("orbit-title", className)}>
    <span>{children}</span>
  </h1>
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
  variant
}: {
  children: ReactNode;
  className?: string;
} & VariantProps<typeof screenMenuGridVariants>) => (
  <div className={cn(screenMenuGridVariants({ variant }), className)}>{children}</div>
);

/** Hovering a menu item focuses it, so mouse and keyboard share one highlight. */
export const focusHoveredItem = (event: MouseEvent<HTMLElement>): void => {
  // Tick only when the highlight actually moves, not on every re-entry.
  if (document.activeElement !== event.currentTarget) {
    playUiFocusSound();
  }

  event.currentTarget.focus();
};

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
      focusHoveredItem(event);
      onMouseEnter?.(event);
    }}
    size="screen"
    variant="screen"
  >
    {children}
  </Button>
);

/**
 * A menu row with its own controls inside. It looks and navigates like a
 * ScreenButton but is a div, because a button cannot contain other buttons.
 */
export const ScreenControlRow = ({
  autoFocus,
  children,
  className,
  ...props
}: ComponentProps<"div">) => {
  const rowRef = useRef<HTMLDivElement>(null);

  // React only applies autoFocus to form controls, so a div focuses itself.
  useEffect(() => {
    if (autoFocus) {
      rowRef.current?.focus();
    }
  }, [autoFocus]);

  return (
    <Button
      asChild
      className={cn("cursor-default active:not-aria-[haspopup]:translate-y-0", className)}
      size="screen"
      variant="screen"
    >
      <div
        {...props}
        data-screen-button="true"
        onMouseDown={(event) => {
          // Keep focus on the row, not the control inside it, or the keyboard
          // would lose its place in the menu after a click.
          event.preventDefault();
          event.currentTarget.focus();
        }}
        onMouseEnter={focusHoveredItem}
        ref={rowRef}
        tabIndex={0}
      >
        {children}
      </div>
    </Button>
  );
};

function handleScreenNavigationKeyDown(event: KeyboardEvent<HTMLElement>): void {
  // Holding confirm through a screen change must not activate the next menu.
  if (event.repeat && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    return;
  }

  if (!MENU_NAVIGATION_KEYS.has(event.key)) {
    return;
  }

  const buttons = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>(SCREEN_BUTTON_SELECTOR)
  );

  if (buttons.length === 0) {
    return;
  }

  event.preventDefault();

  const focusedButtonIndex = buttons.indexOf(document.activeElement as HTMLElement);
  const startingButtonIndex =
    focusedButtonIndex === MISSING_FOCUSED_BUTTON_INDEX
      ? FIRST_BUTTON_INDEX
      : focusedButtonIndex;
  const direction = FORWARD_MENU_NAVIGATION_KEYS.has(event.key)
    ? NEXT_BUTTON_STEP
    : -NEXT_BUTTON_STEP;
  const nextButtonIndex = (startingButtonIndex + direction + buttons.length) % buttons.length;

  buttons[nextButtonIndex]?.focus();
  playUiFocusSound();
}
