/**
 * A bullet pattern is the shape of one enemy volley, described as data. The
 * code that turns a pattern into bullets lives in `systems/bullet-patterns.ts`.
 * New shapes are added here as new members of the union.
 */
export const BULLET_PATTERN_KINDS = {
  AIMED: "aimed"
} as const;

/** One bullet fired straight at the target. */
export type AimedBulletPattern = {
  kind: typeof BULLET_PATTERN_KINDS.AIMED;
  /** Pixels per second. */
  bulletSpeed: number;
};

export type BulletPatternDefinition = AimedBulletPattern;
