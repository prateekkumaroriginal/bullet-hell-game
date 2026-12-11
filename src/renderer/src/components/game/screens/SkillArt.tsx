import type { ReactNode } from "react";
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
  [SKILL_IDS.FLEET_FOOTED]: (
    <>
      <path
        d="M10 92C26 50 62 26 112 18c-8 16-20 26-36 31 12 1 22-1 31-5-9 18-24 28-44 31 8 2 16 2 23 0-12 14-36 21-76 17z"
        fill={LIGHT}
      />
      <path
        d="M28 80c14-22 34-36 62-44M34 86c16-10 34-16 52-18M40 90c12-4 24-6 36-6"
        fill="none"
        opacity="0.6"
        stroke={INK}
        strokeLinecap="round"
        strokeWidth="2.5"
      />
      <path
        d="M4 104h30M14 112h34"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="4"
      />
    </>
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
  // Three bolts fanning out from one muzzle.
  [SKILL_IDS.SPREAD_SHOT]: (
    <>
      <path
        d="M60 104 22 30M60 104V16M60 104l38-74"
        fill="none"
        opacity="0.45"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="5"
      />
      <path d="M12 34 22 8l14 22z" fill="currentColor" />
      <path d="M48 22 60 0l12 22z" fill={LIGHT} />
      <path d="M84 30 98 8l10 26z" fill="currentColor" />
      <circle cx="60" cy="104" fill={LIGHT} r="10" />
      <circle cx="60" cy="104" fill={INK} r="4" />
    </>
  ),
  // One bolt driven straight through two plates.
  [SKILL_IDS.PIERCING_ROUNDS]: (
    <g transform="rotate(-36 60 60)">
      <path d="M34 18h12v84H34zM70 26h12v68H70z" fill="currentColor" />
      <path d="M34 18h5v84h-5zM70 26h5v68h-5z" fill={LIGHT} opacity="0.5" />
      <path d="M-4 54h96l26 6-26 6H-4z" fill={LIGHT} />
      <path
        d="M4 60h80"
        opacity="0.55"
        stroke={INK}
        strokeLinecap="round"
        strokeWidth="2.5"
      />
      <path
        d="M24 44l-8-8M24 76l-8 8M60 46l-6-8M60 74l-6 8"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="4"
      />
    </g>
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
