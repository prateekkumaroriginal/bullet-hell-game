import type { ReactNode } from "react";
import {
  SHOE_BODY_PATH,
  SHOE_INK_PATH,
  SHOE_LIGHT_PATH,
  SHOE_TRACE_SCALE
} from "./skill-art-shoe-paths";
import { SKILL_IDS, type SkillId } from "@/game/config/skill-config";

type SkillArtProps = {
  className?: string;
  skillId: SkillId;
};

const ART_VIEW_BOX = "0 0 120 120";

/**
 * Flat vector illustrations for each skill, drawn inline so they need no
 * image files and can be recolored from CSS:
 * - `currentColor` is the main body color
 * - `--skill-art-light` is the highlight
 * - `--skill-art-ink` is the dark detail color
 */
const LIGHT = "var(--skill-art-light, #ffffff)";
const INK = "var(--skill-art-ink, #121212)";

// The one projectile every weapon skill shares. It points up with the base of
// its body at the origin, so each icon only positions, turns and scales it.
const BULLET = (
  <>
    <path d="M-13 0V-28A13 15 0 0 1 13-28V0z" fill="currentColor" />
    <path d="M-13 5h26v8h-26z" fill="currentColor" />
    <path
      d="M-5.5-27Q-5.5-35 0-37.5"
      fill="none"
      stroke={LIGHT}
      strokeLinecap="round"
      strokeWidth="3.6"
    />
  </>
);

// The generic enemy used wherever an icon needs a target: a spiked drone with
// one angry eye, drawn around the origin with a body radius of 10.
const DRONE = (
  <>
    <path d="M3 -9L0 -17.8L-3 -9zM8.1 -4.7L10 -10L4.7 -8.1zM9 3L17.8 0L9 -3zM4.7 8.1L10 10L8.1 4.7zM-3 9L0 17.8L3 9zM-8.1 4.7L-10 10L-4.7 8.1zM-9 -3L-17.8 0L-9 3zM-4.7 -8.1L-10 -10L-8.1 -4.7z" fill="currentColor" />
    <circle fill="currentColor" r="10" />
    <circle cy="0.8" fill={INK} r="6.2" />
    <circle cy="0.8" fill={LIGHT} r="4.6" />
    <circle cy="1.8" fill={INK} r="2" />
    <path d="M-5.8-1.4A6.2 6.2 0 0 1 5.8-1.4L0 1z" fill={INK} />
  </>
);

const SKILL_ART_BY_ID = {
  [SKILL_IDS.HEAVY_SHOT]: (
    <g transform="rotate(-36 60 60)">
      <path
        d="M2 48h20M-6 60h26M4 72h18"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="4"
      />
      <path
        d="M30 42h42c16 0 28 9 36 18-8 9-20 18-36 18H30z"
        fill="currentColor"
      />
      <path d="M30 42h12v36H30z" fill={LIGHT} opacity="0.55" />
      <path d="M52 42v36M60 42v36" stroke={INK} strokeWidth="3" />
      <path
        d="M70 48c12 0 22 5 30 12"
        fill="none"
        stroke={LIGHT}
        strokeLinecap="round"
        strokeWidth="4"
      />
    </g>
  ),
  // A high-top with ankle wings.
  [SKILL_IDS.FLEET_FOOTED]: (
    <g transform={`scale(${SHOE_TRACE_SCALE})`}>
      <path d={SHOE_LIGHT_PATH} fill={LIGHT} />
      <path d={SHOE_BODY_PATH} fill="currentColor" />
      <path d={SHOE_INK_PATH} fill={INK} stroke={INK} strokeWidth="1.5" />
    </g>
  ),
  [SKILL_IDS.MAGNET_CORE]: (
    <>
      <g transform="rotate(32 60 60)">
        <path
          d="M30 22v40a30 30 0 0 0 60 0V22H68v40a8 8 0 0 1-16 0V22z"
          fill="currentColor"
        />
        <path d="M30 22h22v15H30zM68 22h22v15H68z" fill={LIGHT} />
      </g>
      <path
        d="M16 22l8 8M10 40h11M30 10v11"
        stroke={LIGHT}
        strokeLinecap="round"
        strokeWidth="4"
      />
    </>
  ),
  [SKILL_IDS.RAPID_FIRE]: (
    <>
      <path d="M70 6 26 66h28l-10 48 50-64H64z" fill="currentColor" />
      <path d="M70 6 26 66h14z" fill={LIGHT} opacity="0.6" />
      <path
        d="M8 30h22M4 46h16M92 80h20M98 96h16"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="4"
      />
    </>
  ),
  [SKILL_IDS.REINFORCED_HULL]: (
    <>
      <path
        d="M60 8 20 24v32c0 26 18 46 40 56 22-10 40-30 40-56V24z"
        fill="currentColor"
      />
      <path
        d="M60 8 20 24v32c0 26 18 46 40 56z"
        fill={LIGHT}
        opacity="0.45"
      />
      <path
        d="M60 38v40M40 58h40"
        stroke={INK}
        strokeLinecap="round"
        strokeWidth="10"
      />
    </>
  ),
  // Two bullets side by side, flying apart.
  [SKILL_IDS.SPREAD_SHOT]: (
    <>
      <g transform="translate(37 40) rotate(30) scale(1.2) translate(0 15)">{BULLET}</g>
      <g transform="translate(80 83) rotate(62) scale(1.2) translate(0 15)">{BULLET}</g>
    </>
  ),
  // One bullet that has gone straight through two drones.
  [SKILL_IDS.PIERCING_ROUNDS]: (
    <>
      <g transform="translate(36 90) scale(1.4)">{DRONE}</g>
      <g transform="translate(73 53) scale(1.4)">{DRONE}</g>
      <path
        d="M6 114 90 30"
        stroke={LIGHT}
        strokeLinecap="round"
        strokeWidth="5"
      />
      <path d="M19.4 102.8 21.0 98.2 16.2 98.1 20.5 96.0 17.2 92.4 21.8 94.0 21.9 89.2 24.0 93.5 27.6 90.2 26.0 94.8 30.8 94.9 26.5 97.0 29.8 100.6 25.2 99.0 25.1 103.8 23.0 99.5zM38.4 83.8 40.0 79.2 35.2 79.1 39.5 77.0 36.2 73.4 40.8 75.0 40.9 70.2 43.0 74.5 46.6 71.2 45.0 75.8 49.8 75.9 45.5 78.0 48.8 81.6 44.2 80.0 44.1 84.8 42.0 80.5zM56.4 65.8 58.0 61.2 53.2 61.1 57.5 59.0 54.2 55.4 58.8 57.0 58.9 52.2 61.0 56.5 64.6 53.2 63.0 57.8 67.8 57.9 63.5 60.0 66.8 63.6 62.2 62.0 62.1 66.8 60.0 62.5zM75.4 46.8 77.0 42.2 72.2 42.1 76.5 40.0 73.2 36.4 77.8 38.0 77.9 33.2 80.0 37.5 83.6 34.2 82.0 38.8 86.8 38.9 82.5 41.0 85.8 44.6 81.2 43.0 81.1 47.8 79.0 43.5z" fill={LIGHT} />
      <g transform="translate(101 19) rotate(45) scale(0.62) translate(0 15)">{BULLET}</g>
    </>
  ),
  // Two bullets, one behind the other on the same line.
  [SKILL_IDS.REPEATER]: (
    <>
      <g transform="translate(83 37) rotate(45) translate(0 15)">{BULLET}</g>
      <g transform="translate(38 82) rotate(45) translate(0 15)">{BULLET}</g>
    </>
  ),
  // One bullet glancing off a drone toward the next one.
  [SKILL_IDS.RICOCHET_ROUNDS]: (
    <>
      <g transform="translate(80 72) scale(1.9)">{DRONE}</g>
      <g transform="translate(22 22) scale(1.05)">{DRONE}</g>
      <path d="M2 108 9 118 62 78 59 72z" fill={LIGHT} />
      <path
        d="M60 74 47 50"
        stroke={LIGHT}
        strokeLinecap="round"
        strokeWidth="3.5"
      />
      <path d="M66.2 83.4 60.4 79.3 58.1 86.0 57.0 79.0 50.6 82.2 54.7 76.4 48.0 74.1 55.0 73.0 51.8 66.6 57.6 70.7 59.9 64.0 61.0 71.0 67.4 67.8 63.3 73.6 70.0 75.9 63.0 77.0z" fill={LIGHT} />
      <g transform="translate(40 40) rotate(-35) scale(0.42) translate(0 15)">{BULLET}</g>
    </>
  ),
  // A ship core with three drones on a tilted orbit.
  [SKILL_IDS.ORBIT_DRONES]: (
    <>
      <ellipse
        cx="60"
        cy="60"
        fill="none"
        opacity="0.6"
        rx="52"
        ry="26"
        stroke="currentColor"
        strokeDasharray="6 7"
        strokeWidth="4"
        transform="rotate(-24 60 60)"
      />
      <path d="M60 30 80 78 60 68 40 78z" fill={LIGHT} />
      <path d="M60 30v38" stroke={INK} strokeWidth="3" />
      <circle cx="14" cy="80" fill="currentColor" r="11" />
      <circle cx="14" cy="80" fill={LIGHT} r="4" />
      <circle cx="106" cy="40" fill="currentColor" r="11" />
      <circle cx="106" cy="40" fill={LIGHT} r="4" />
      <circle cx="84" cy="96" fill="currentColor" r="8" />
    </>
  ),
  // A jagged arc jumping across three targets.
  [SKILL_IDS.ARC_ROUNDS]: (
    <>
      <path
        d="M16 96 40 66 32 58 62 44 54 34 100 16"
        fill="none"
        stroke={LIGHT}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="7"
      />
      <path
        d="M16 96 40 66 32 58 62 44 54 34 100 16"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="3"
      />
      <circle cx="16" cy="96" fill="currentColor" r="12" />
      <circle cx="16" cy="96" fill={INK} r="5" />
      <circle cx="58" cy="40" fill="currentColor" r="10" />
      <circle cx="58" cy="40" fill={INK} r="4" />
      <circle cx="100" cy="16" fill="currentColor" r="12" />
      <circle cx="100" cy="16" fill={INK} r="5" />
      <path
        d="M78 70l10 4M84 56l12-2M26 34l-8-8"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="4"
      />
    </>
  )
} as const satisfies Record<SkillId, ReactNode>;

export const SkillArt = ({ className, skillId }: SkillArtProps) => (
  <svg aria-hidden="true" className={className} viewBox={ART_VIEW_BOX}>
    {SKILL_ART_BY_ID[skillId]}
  </svg>
);
