import type { CSSProperties, PointerEvent } from "react";
import { playUiFocusSound } from "@/game/audio/game-audio";
import {
  getSkillStatLabel,
  SKILL_CARD_MAX_TILT_DEGREES,
  SKILL_CARD_REST_TILT_DEGREES
} from "@/game/config/skill-card-config";
import {
  SKILL_STAR_COUNT,
  SKILL_IDS,
  type SkillId
} from "@/game/config/skill-config";
import { type SkillSelectionState } from "@/game/state/use-game-ui-store";
import { SkillArt } from "./SkillArt";

type SkillAccent = "amber" | "cyan" | "violet" | "rose" | "lime";

type SkillSelectionChoice = NonNullable<SkillSelectionState>["choices"][number];

type SkillCardProps = {
  autoFocus: boolean;
  choice: SkillSelectionChoice;
  /** Position in the hand; drives the deal-in stagger and resting lean. */
  index: number;
  /** True once any card has been picked, so the hand stops taking input. */
  isLocked: boolean;
  isPicked: boolean;
  isTabStop: boolean;
  onSelect: (skillId: SkillId) => void;
  /** Number key that picks this card, shown in the corner badge. */
  shortcutKey: number;
};

type SkillChipProps = {
  name: string;
  skillId: SkillId;
  stackCount: number;
};

/** What to do with the first rank the player does not own yet. */
type NextRankDisplay = "hidden" | "preview" | "gained";

type RankPipState = "filled" | "next" | "gained" | "empty";

const NEXT_RANK_STEP = 1;
const HALF = 0.5;
const FULL_RANGE = 2;
const TILT_X_PROPERTY = "--skill-tilt-x";
const TILT_Y_PROPERTY = "--skill-tilt-y";

export const SKILL_ACCENT_BY_ID = {
  [SKILL_IDS.RAPID_FIRE]: "rose",
  [SKILL_IDS.HEAVY_SHOT]: "amber",
  [SKILL_IDS.FLEET_FOOTED]: "cyan",
  [SKILL_IDS.MAGNET_CORE]: "violet",
  [SKILL_IDS.REINFORCED_HULL]: "lime",
  [SKILL_IDS.SPREAD_SHOT]: "amber",
  [SKILL_IDS.PIERCING_ROUNDS]: "violet",
  [SKILL_IDS.REPEATER]: "rose",
  [SKILL_IDS.RICOCHET_ROUNDS]: "cyan",
  [SKILL_IDS.ORBIT_DRONES]: "lime",
  [SKILL_IDS.ARC_ROUNDS]: "cyan"
} as const satisfies Record<SkillId, SkillAccent>;

const getRankPipState = (
  pipIndex: number,
  stackCount: number,
  nextRank: NextRankDisplay
): RankPipState => {
  if (pipIndex < stackCount) {
    return "filled";
  }

  if (pipIndex === stackCount && nextRank !== "hidden") {
    return nextRank === "gained" ? "gained" : "next";
  }

  return "empty";
};

/** Row of rank diamonds shared by the full card and the compact chip. */
const SkillRank = ({
  nextRank,
  stackCount
}: {
  nextRank: NextRankDisplay;
  stackCount: number;
}) => (
  <span
    aria-label={`Rank ${stackCount} of ${SKILL_STAR_COUNT}`}
    className="skill-rank"
    role="img"
  >
    {Array.from({ length: SKILL_STAR_COUNT }, (_, pipIndex) => (
      <span
        className="skill-rank__pip"
        data-state={getRankPipState(pipIndex, stackCount, nextRank)}
        key={pipIndex}
      />
    ))}
  </span>
);

/**
 * Leans the card toward the pointer. This writes CSS variables straight onto
 * the element instead of using React state: pointer moves fire many times per
 * second, and a state update would re-render the whole card each time.
 */
const tiltTowardPointer = (event: PointerEvent<HTMLButtonElement>): void => {
  const card = event.currentTarget;
  const bounds = card.getBoundingClientRect();
  const offsetX = (event.clientX - bounds.left) / bounds.width - HALF;
  const offsetY = (event.clientY - bounds.top) / bounds.height - HALF;

  card.style.setProperty(
    TILT_Y_PROPERTY,
    `${offsetX * FULL_RANGE * SKILL_CARD_MAX_TILT_DEGREES}deg`
  );
  card.style.setProperty(
    TILT_X_PROPERTY,
    `${-offsetY * FULL_RANGE * SKILL_CARD_MAX_TILT_DEGREES}deg`
  );
};

const resetTilt = (event: PointerEvent<HTMLButtonElement>): void => {
  event.currentTarget.style.removeProperty(TILT_X_PROPERTY);
  event.currentTarget.style.removeProperty(TILT_Y_PROPERTY);
};

/** Full-size selectable card for the level-up screen. */
export const SkillCard = ({
  autoFocus,
  choice,
  index,
  isLocked,
  isPicked,
  isTabStop,
  onSelect,
  shortcutKey
}: SkillCardProps) => {
  const nextStackCount = choice.stackCount + NEXT_RANK_STEP;
  const slotStyle = {
    "--skill-index": index,
    "--skill-rest-tilt": `${SKILL_CARD_REST_TILT_DEGREES[index] ?? 0}deg`
  } as CSSProperties;

  return (
    <div
      className="skill-slot"
      data-picked={isPicked}
      data-skill-accent={SKILL_ACCENT_BY_ID[choice.id]}
      style={slotStyle}
    >
      <button
        aria-disabled={isLocked}
        aria-label={`${choice.name}. ${choice.summary} Rank ${choice.stackCount} to ${nextStackCount}.`}
        autoFocus={autoFocus}
        className="skill-print"
        data-skill-card="true"
        onClick={() => {
          if (!isLocked) {
            onSelect(choice.id);
          }
        }}
        onMouseEnter={(event) => {
          if (isLocked) {
            return;
          }

          if (document.activeElement !== event.currentTarget) {
            playUiFocusSound();
          }

          event.currentTarget.focus();
        }}
        onPointerLeave={resetTilt}
        onPointerMove={tiltTowardPointer}
        tabIndex={isTabStop ? 0 : -1}
        type="button"
      >
        <span aria-hidden="true" className="skill-print__streaks">
          <span />
        </span>
        <span aria-hidden="true" className="skill-print__halftone" />
        <span aria-hidden="true" className="skill-print__grain" />
        <SkillArt className="skill-print__art" skillId={choice.id} />
        <span className="skill-print__top">
          <SkillArt className="skill-print__icon" skillId={choice.id} />
          <SkillRank
            nextRank={isPicked ? "gained" : "preview"}
            stackCount={choice.stackCount}
          />
          <span aria-hidden="true" className="skill-print__key">
            {shortcutKey}
          </span>
        </span>
        <span className="skill-print__bottom">
          <span className="skill-print__name">
            {choice.name.split(" ").map((word) => (
              <span key={word}>{word}</span>
            ))}
          </span>
          <span className="skill-print__band">
            {isPicked ? `Rank ${nextStackCount}` : getSkillStatLabel(choice.id)}
          </span>
        </span>
        <span aria-hidden="true" className="skill-print__flash" />
      </button>
    </div>
  );
};

/** Compact, non-interactive version of the card for the pause menu. */
export const SkillChip = ({ name, skillId, stackCount }: SkillChipProps) => (
  <div className="skill-chip" data-skill-accent={SKILL_ACCENT_BY_ID[skillId]}>
    <span aria-hidden="true" className="skill-chip__icon">
      <SkillArt skillId={skillId} />
    </span>
    <span className="skill-chip__name">{name}</span>
    <SkillRank nextRank="hidden" stackCount={stackCount} />
  </div>
);
