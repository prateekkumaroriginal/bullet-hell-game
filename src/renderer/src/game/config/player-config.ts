import playerSpaceshipUrl from "../../../../../assets/spaceship.png?url";

/** Where the ship starts, as a share of the arena: centred, near the bottom. */
export const PLAYER_START_X_RATIO = 0.5;
export const PLAYER_START_Y_RATIO = 0.78;
export const PLAYER_SIZE = 28;
export const PLAYER_RADIUS = PLAYER_SIZE / 2;
/** Enemy bullets only hit this small core of the ship, not the full body. */
export const PLAYER_BULLET_HURT_RADIUS = 7;
export const PLAYER_TEXTURE_KEY = "player-spaceship";
export const PLAYER_TEXTURE_URL = playerSpaceshipUrl;
// The ship art is intentionally larger than the damage hitbox, as in bullet hell games.
export const PLAYER_DISPLAY_SIZE = 56;
export const PLAYER_BULLET_MUZZLE_OFFSET = PLAYER_DISPLAY_SIZE / 2;
export const PLAYER_SPRITE_FORWARD_ROTATION_OFFSET_RADIANS = Math.PI / 2;
export const PLAYER_MOVE_SPEED = 360;
export const PLAYER_MAX_HEALTH = 100;
export const PLAYER_ENEMY_CONTACT_DAMAGE = 20;
export const PLAYER_DAMAGE_INVULNERABILITY_MS = 900;

/**
 * Dash: a short burst of speed that passes through bullets and enemies.
 * Distance and duration together set the dash speed.
 */
export const PLAYER_DASH = {
  DISTANCE: 200,
  DURATION_MS: 150,
  COOLDOWN_MS: 1500,
  /** Outlasts the dash itself so its last few frames are forgiving. */
  INVULNERABILITY_MS: 250
} as const;

export const PLAYER_DASH_KEY_LABEL = "Space";
