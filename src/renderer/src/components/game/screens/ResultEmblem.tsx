import type { ReactNode } from "react";
import { type ResultTone } from "@/game/config/session-outro-config";

type ResultEmblemProps = {
  className?: string;
  tone: ResultTone;
};

const EMBLEM_VIEW_BOX = "0 0 120 120";

/**
 * Flat vector emblems for the result screens, drawn the same way as the skill
 * art so they can be recolored from CSS:
 * - `currentColor` is the main body color
 * - `--skill-art-light` is the highlight
 */
const LIGHT = "var(--skill-art-light, #ffffff)";

/** One half of the Reinforced Hull shield after it has split down a crack. */
const HULL_LEFT_HALF = "M57 9 17 25v32c0 25 17 45 39 55L45 75l18-22-16-18z";
const HULL_RIGHT_HALF = "M63 9l40 16v32c0 25-17 45-39 55L53 75l18-22-16-18z";

const EMBLEM_BY_TONE = {
  success: (
    <>
      <path
        d="M60 6 72.9 40.2 109.5 41.9 80.9 64.8 90.6 100.1 60 80 29.4 100.1 39.1 64.8 10.5 41.9 47.1 40.2z"
        fill="currentColor"
      />
      <path
        d="M60 6 47.1 40.2 10.5 41.9 39.1 64.8 29.4 100.1 60 80z"
        fill={LIGHT}
        opacity="0.5"
      />
      <path
        d="M104 8v14M97 15h14M12 12l7 7"
        stroke={LIGHT}
        strokeLinecap="round"
        strokeWidth="4"
      />
    </>
  ),
  danger: (
    <>
      <g transform="translate(-6 0) rotate(-6 56 112)">
        <path d={HULL_LEFT_HALF} fill="currentColor" />
        <path d={HULL_LEFT_HALF} fill={LIGHT} opacity="0.45" />
      </g>
      <g transform="translate(6 3) rotate(7 64 112)">
        <path d={HULL_RIGHT_HALF} fill="currentColor" />
      </g>
      <path d="M55 4l5 9-8 3zM8 100l9-3-2 9zM108 96l-9-1 5 8z" fill={LIGHT} />
    </>
  )
} as const satisfies Record<ResultTone, ReactNode>;

export const ResultEmblem = ({ className, tone }: ResultEmblemProps) => (
  <svg aria-hidden="true" className={className} viewBox={EMBLEM_VIEW_BOX}>
    {EMBLEM_BY_TONE[tone]}
  </svg>
);
