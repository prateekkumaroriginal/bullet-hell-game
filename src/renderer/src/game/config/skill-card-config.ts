import {
  SKILL_DEFINITION_BY_ID,
  SKILL_STAT_DEFINITIONS,
  SKILL_STAT_FORMATS,
  type SkillId
} from "./skill-config";

/** How far a card leans toward the pointer, in degrees. */
export const SKILL_CARD_MAX_TILT_DEGREES = 8;

/**
 * How long the "stamp" animation plays before the pick is sent to the game.
 * Gameplay is already frozen on the level-up screen, so this delay costs
 * nothing except the time the player spends watching the card land.
 */
export const SKILL_CARD_PICK_DELAY_MS = 520;

/** Resting lean of each card in the hand, by position. */
export const SKILL_CARD_REST_TILT_DEGREES = [-3, 0, 3] as const;

const PERCENT = 100;

const formatSigned = (value: number, unit = ""): string =>
  `${value > 0 ? "+" : ""}${value}${unit}`;

/**
 * One-line "what do I get per rank" label, derived from the same numbers the
 * gameplay uses, so the card can never disagree with the actual effect. It
 * describes the skill's first effect, its headline.
 */
export function getSkillStatLabel(skillId: SkillId): string {
  const [headline] = SKILL_DEFINITION_BY_ID[skillId].effects;
  const stat = SKILL_STAT_DEFINITIONS[headline.stat];
  const amount =
    stat.format === SKILL_STAT_FORMATS.PERCENT
      ? formatSigned(Math.round(headline.perRank * PERCENT), "%")
      : formatSigned(headline.perRank);

  return `${amount} ${stat.label}`;
}
