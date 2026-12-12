/**
 * Enemy bullets are short, pointed magenta shells: much stubbier than the
 * player's long green bolts, so the two can never be confused in a crowded
 * arena, while the nose and tail still show which way a shot is going.
 */
export const ENEMY_BULLET_POOL_SIZE = 512;
export const ENEMY_BULLET_DAMAGE = 10;
/** Collision radius, centred on the shell. The nose tip and tail are harmless. */
export const ENEMY_BULLET_HIT_RADIUS = 6;
/** Longer than the tail, so a bullet is fully off the arena before it vanishes. */
export const ENEMY_BULLET_DESPAWN_PADDING = 48;

/**
 * One layer of the shell, as distances in texture pixels from its centre.
 * Layers share one outline shape: a curved nose and a notch cut in the back.
 */
export type EnemyBulletShellLayer = {
  color: string;
  noseLength: number;
  backLength: number;
  halfWidth: number;
  notchDepth: number;
};

/** A streak behind the shell that fades to nothing at its far end. */
export type EnemyBulletTailLayer = {
  color: string;
  length: number;
  halfWidth: number;
  alpha: number;
};

const ENEMY_BULLET_COLOR = "#ff2f9e";

/** The texture points right (angle 0); bullets rotate it to face their path. */
export const ENEMY_BULLET_VISUAL = {
  TEXTURE_KEY: "enemy-bullet-shell",
  TEXTURE_WIDTH: 112,
  TEXTURE_HEIGHT: 56,
  /** Centre of the shell in the texture; also the point the hitbox sits on. */
  CENTER_X: 78,
  CENTER_Y: 28,
  /** Drawn larger than it is shown, so it stays sharp at any rotation. */
  DISPLAY_SCALE: 0.62,
  /** A new bullet grows from this scale to full size, so its origin reads. */
  SPAWN_SCALE_RATIO: 0.35,
  SPAWN_GROW_MS: 150,
  GLOW: {
    COLOR: ENEMY_BULLET_COLOR,
    RADIUS: 28,
    ALPHA: 0.55,
    MID_STOP: 0.5,
    MID_ALPHA: 0.19
  },
  /** Drawn in order, so later layers sit on top. */
  TAIL_LAYERS: [
    { color: ENEMY_BULLET_COLOR, length: 74, halfWidth: 9, alpha: 0.85 },
    { color: "#ffb3dc", length: 44, halfWidth: 4, alpha: 0.9 }
  ],
  /** Where the tail meets the shell, measured back from the shell's centre. */
  TAIL_ATTACH_OFFSET: 8,
  /** How fast the tail narrows: its width at the halfway point. */
  TAIL_MID_WIDTH_RATIO: 0.6,
  SHELL_LAYERS: [
    // The dark rim keeps the shell readable on top of bright explosions.
    { color: "#4a0630", noseLength: 26, backLength: 20, halfWidth: 15, notchDepth: 8 },
    { color: ENEMY_BULLET_COLOR, noseLength: 23, backLength: 17, halfWidth: 12.5, notchDepth: 8 },
    { color: "#ffffff", noseLength: 15, backLength: 8, halfWidth: 6.5, notchDepth: 4 }
  ],
  /** The widest point sits slightly behind the centre. */
  SHELL_SHOULDER_OFFSET: 2,
  SHELL_NOSE_CURVE_RATIO: 0.45,
  SHELL_BACK_WIDTH_RATIO: 0.75
} as const satisfies {
  TAIL_LAYERS: readonly EnemyBulletTailLayer[];
  SHELL_LAYERS: readonly EnemyBulletShellLayer[];
  [key: string]: unknown;
};

/** Tint for effects that belong to enemy fire (muzzle sparks). */
export const ENEMY_BULLET_FX_COLOR = 0xff2f9e;
