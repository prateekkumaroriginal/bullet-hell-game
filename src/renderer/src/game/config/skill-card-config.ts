import { SKILL_DEFINITION_BY_ID, type SkillId } from "./skill-config";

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
 * gameplay uses, so the card can never disagree with the actual effect.
 */
export function getSkillStatLabel(skillId: SkillId): string {
  const { modifierDelta } = SKILL_DEFINITION_BY_ID[skillId];

  if (modifierDelta.fireCooldownMultiplierDelta !== 0) {
    const percent = Math.round(modifierDelta.fireCooldownMultiplierDelta * PERCENT);

    return `${formatSigned(percent, "%")} cooldown`;
  }

  if (modifierDelta.bulletDamageBonus !== 0) {
    return `${formatSigned(modifierDelta.bulletDamageBonus)} damage`;
  }

  if (modifierDelta.moveSpeedMultiplierDelta !== 0) {
    const percent = Math.round(modifierDelta.moveSpeedMultiplierDelta * PERCENT);

    return `${formatSigned(percent, "%")} move speed`;
  }

  if (modifierDelta.experienceAttractRadiusBonus !== 0) {
    return `${formatSigned(modifierDelta.experienceAttractRadiusBonus)} pickup range`;
  }

  if (modifierDelta.maxHealthBonus !== 0) {
    return `${formatSigned(modifierDelta.maxHealthBonus)} max health`;
  }

  return "";
}
