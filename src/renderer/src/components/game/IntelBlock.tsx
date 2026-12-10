import type { ElementType, ReactNode } from "react";
import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type IntelRow = {
  /** Drawn before the label. */
  icon?: LucideIcon;
  /** Colours the icon only; the label and value keep their own colours. */
  iconClassName?: string;
  label: string;
  value: string;
  /** Shown in the danger colour, for the one value that is a warning. */
  isDanger?: boolean;
};

type IntelTextElement = ElementType<{ className?: string; children?: ReactNode }>;

type IntelBlockProps = {
  /** Extra content under the stat rows, such as a hint. */
  children?: ReactNode;
  className?: string;
  description: string;
  /**
   * Which element renders the description and the name. A dialog passes its
   * own title and description parts here so screen readers announce them.
   */
  descriptionAs?: IntelTextElement;
  eyebrow: string;
  footer?: ReactNode;
  name: string;
  rows?: readonly IntelRow[];
  /** A short bold line between the name and the description. */
  summary?: string;
  titleAs?: IntelTextElement;
  visual: ReactNode;
};

/**
 * The record card for one enemy or skill: picture on the left; name,
 * description and stat rows stacked on the right. The first-encounter popup
 * and the archive both render this, so the two always look the same.
 *
 * `@container` makes the block respond to the width of the panel it sits in
 * instead of the window: the same component is wide in the popup and narrow
 * in the archive, and a window-based breakpoint could not tell those apart.
 */
export const IntelBlock = ({
  children,
  className,
  description,
  descriptionAs: Description = "p",
  eyebrow,
  footer,
  name,
  rows = [],
  summary,
  titleAs: Title = "h2",
  visual
}: IntelBlockProps) => (
  <div className={cn("@container w-full", className)}>
    <div className="flex min-h-full flex-col justify-center gap-9 @lg:flex-row @lg:items-center @lg:justify-start">
      <div className="grid w-40 shrink-0 place-items-center @lg:w-auto @lg:flex-[0.8]">
        {visual}
      </div>
      <div className="flex min-w-0 flex-col gap-5 @lg:flex-[1.1]">
        <span className="text-xs font-bold uppercase tracking-[0.3em] text-[var(--game-accent)]">
          {eyebrow}
        </span>
        <Title className="flex flex-col gap-4 text-4xl font-bold uppercase italic leading-[0.9] tracking-[0.02em] text-[var(--game-ink)] after:h-1.5 after:w-20 after:-skew-x-12 after:bg-[var(--game-accent)] after:content-[''] @2xl:text-5xl @4xl:text-6xl">
          {name}
        </Title>
        {summary && (
          <span className="text-lg font-bold text-[var(--game-ink)]">
            {summary}
          </span>
        )}
        <Description className="text-base font-medium leading-7 text-zinc-300 @2xl:text-lg">
          {description}
        </Description>
        {rows.length > 0 && (
          <div className="flex flex-col">
            {rows.map((row) => (
              <div
                className="flex items-center justify-between gap-8 border-b border-white/5 py-3 last:border-b-0"
                key={row.label}
              >
                <span className="flex items-center gap-3.5 text-sm font-semibold uppercase tracking-[0.2em] text-zinc-400">
                  {row.icon && (
                    <row.icon
                      aria-hidden="true"
                      className={cn("size-5 shrink-0", row.iconClassName)}
                    />
                  )}
                  {row.label}
                </span>
                <span
                  className={cn(
                    "text-right text-xl font-bold uppercase italic text-[var(--game-ink)]",
                    row.isDanger && "text-rose-400"
                  )}
                >
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        )}
        {children}
        {footer}
      </div>
    </div>
  </div>
);
