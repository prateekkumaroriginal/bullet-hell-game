import Phaser from "phaser";
import {
  STAR_COLOR,
  STAR_TILE_SIZE,
  type StarLayerDefinition
} from "../config/arena-config";
import {
  ENEMY_BULLET_VISUAL,
  type EnemyBulletShellLayer,
  type EnemyBulletTailLayer
} from "../config/enemy-bullet-config";
import { HEALTH_PICKUP_VISUAL } from "../config/health-pickup-config";
import { PLAYER_TEXTURE_KEY } from "../config/player-config";
import { FX_TEXTURE_KEYS, FX_TEXTURE_SIZES, PHASE_ECHO as ECHO } from "../config/fx-config";

const FULL_CIRCLE_RADIANS = Math.PI * 2;
const HALF = 0.5;
const GRADIENT_START = 0;
const GRADIENT_END = 1;
const SPARK_CORE_STOP = 0.18;
const SPARK_HALO_STOP = 0.45;
const SPARK_HALO_ALPHA = 0.35;
const GLOW_MID_STOP = 0.4;
const GLOW_MID_ALPHA = 0.28;
const STAR_WHITE = "#ffffff";
const GEM_WIDTH_RATIO = 0.62;
const GEM_OUTLINE_WIDTH = 2;
const GEM_MID_COLOR = "#c4c4c4";
const GEM_SHADE_COLOR = "#8a8a8a";
const COLOR_BYTE_MAX = 255;
const HEX_RADIX = 16;
const HEX_BYTE_LENGTH = 2;

/**
 * Textures are generated once at runtime from canvas drawing instead of being
 * shipped as PNGs. Phaser keeps them in the global TextureManager, so every
 * scene restart reuses them; `ensure*` checks make this safe to call repeatedly.
 *
 * All of these are white or neutral on purpose: game objects tint them, which
 * lets one texture serve every color of spark/ring/glow in the game.
 */
export function ensureFxTextures(scene: Phaser.Scene): void {
  ensureCanvasTexture(scene, FX_TEXTURE_KEYS.ECHO, ECHO.TEXTURE_SIZE, (context, size) => {
    const ship = scene.textures.get(PLAYER_TEXTURE_KEY).getSourceImage();
    if (!(ship instanceof HTMLImageElement || ship instanceof HTMLCanvasElement)) return;
    context.imageSmoothingQuality = "high";
    context.drawImage(ship, 0, 0, size, size);
    // Lighten only the hull. Phaser tints this one texture for all six copies.
    context.globalCompositeOperation = "source-atop";
    context.globalAlpha = ECHO.SILHOUETTE_MIX;
    context.fillStyle = STAR_WHITE;
    context.fillRect(0, 0, size, size);
  });
  ensureCanvasTexture(scene, FX_TEXTURE_KEYS.WAKE, ECHO.TEXTURE_SIZE, drawWake);
  ensureCanvasTexture(scene, FX_TEXTURE_KEYS.SPARK, FX_TEXTURE_SIZES.SPARK, drawSpark);
  ensureCanvasTexture(scene, FX_TEXTURE_KEYS.GLOW, FX_TEXTURE_SIZES.GLOW, drawGlow);
  ensureCanvasTexture(scene, FX_TEXTURE_KEYS.RING, FX_TEXTURE_SIZES.RING, drawRing);
  ensureCanvasTexture(scene, FX_TEXTURE_KEYS.GEM, FX_TEXTURE_SIZES.GEM, drawGem);
  ensureCanvasTexture(scene, FX_TEXTURE_KEYS.CROSS, FX_TEXTURE_SIZES.CROSS, drawCross);
  ensureCanvasTexture(scene, FX_TEXTURE_KEYS.LANE, FX_TEXTURE_SIZES.LANE, drawLane);
}

/**
 * Unlike the neutral textures above, the enemy bullet has its colours baked
 * in: a white-hot core, a magenta body and a dark rim. Tinting a white texture
 * could only give one flat colour, and that contrast is what makes a bullet
 * easy to spot against explosions.
 */
export function ensureEnemyBulletTexture(scene: Phaser.Scene): void {
  ensureCanvasTexture(
    scene,
    ENEMY_BULLET_VISUAL.TEXTURE_KEY,
    ENEMY_BULLET_VISUAL.TEXTURE_WIDTH,
    drawEnemyBullet,
    ENEMY_BULLET_VISUAL.TEXTURE_HEIGHT
  );
}

export function ensureStarTexture(
  scene: Phaser.Scene,
  layer: StarLayerDefinition
): void {
  ensureCanvasTexture(scene, layer.textureKey, STAR_TILE_SIZE, (context, size) => {
    drawStarField(context, size, layer);
  });
}

function ensureCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  size: number,
  draw: (context: CanvasRenderingContext2D, size: number) => void,
  /** Most textures are square; pass this only for one that is not. */
  height = size
): void {
  if (scene.textures.exists(key)) {
    return;
  }

  const texture = scene.textures.createCanvas(key, size, height);

  if (!texture) {
    return;
  }

  draw(texture.context, size);
  texture.refresh();
}

function drawSpark(context: CanvasRenderingContext2D, size: number): void {
  const center = size * HALF;
  const gradient = context.createRadialGradient(
    center,
    center,
    0,
    center,
    center,
    center
  );

  gradient.addColorStop(GRADIENT_START, "rgba(255,255,255,1)");
  gradient.addColorStop(SPARK_CORE_STOP, "rgba(255,255,255,1)");
  gradient.addColorStop(SPARK_HALO_STOP, `rgba(255,255,255,${SPARK_HALO_ALPHA})`);
  gradient.addColorStop(GRADIENT_END, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
}

/**
 * A strip that is solid along its length and soft across its width. Stretched
 * with `setDisplaySize` it draws a beam of any length with no redraw.
 */
function drawLane(context: CanvasRenderingContext2D, size: number): void {
  const gradient = context.createLinearGradient(0, 0, 0, size);

  gradient.addColorStop(GRADIENT_START, "rgba(255,255,255,0)");
  gradient.addColorStop(HALF, "rgba(255,255,255,1)");
  gradient.addColorStop(GRADIENT_END, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
}

function drawGlow(context: CanvasRenderingContext2D, size: number): void {
  const center = size * HALF;
  const gradient = context.createRadialGradient(
    center,
    center,
    0,
    center,
    center,
    center
  );

  gradient.addColorStop(GRADIENT_START, "rgba(255,255,255,1)");
  gradient.addColorStop(GLOW_MID_STOP, `rgba(255,255,255,${GLOW_MID_ALPHA})`);
  gradient.addColorStop(GRADIENT_END, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
}

function drawWake(context: CanvasRenderingContext2D, size: number): void {
  const center = size * HALF;
  context.translate(center, center);
  context.scale(size / ECHO.WAKE_SIZE, size / ECHO.WAKE_SIZE);
  const radius = ECHO.WAKE_SIZE * HALF;
  const glow = context.createRadialGradient(0, 0, 0, 0, 0, radius);
  glow.addColorStop(0, "#ffffff80");
  glow.addColorStop(1, "#ffffff00");
  context.fillStyle = glow;
  context.save();
  context.scale(1, HALF);
  context.fillRect(-radius, -radius, ECHO.WAKE_SIZE, ECHO.WAKE_SIZE);
  context.restore();
}

function drawRing(context: CanvasRenderingContext2D, size: number): void {
  const center = size * HALF;
  const radius =
    center - FX_TEXTURE_SIZES.RING_LINE_WIDTH - FX_TEXTURE_SIZES.RING_GLOW_BLUR;

  context.strokeStyle = STAR_WHITE;
  context.lineWidth = FX_TEXTURE_SIZES.RING_LINE_WIDTH;
  context.shadowColor = STAR_WHITE;
  context.shadowBlur = FX_TEXTURE_SIZES.RING_GLOW_BLUR;
  context.beginPath();
  context.arc(center, center, radius, 0, FULL_CIRCLE_RADIANS);
  context.stroke();
}

/** A plus sign: two rounded bars crossing in the middle. */
function drawCross(context: CanvasRenderingContext2D, size: number): void {
  const armThickness = size * HEALTH_PICKUP_VISUAL.CROSS_ARM_RATIO;
  const armLength = size * HEALTH_PICKUP_VISUAL.CROSS_LENGTH_RATIO;
  const armStart = (size - armLength) * HALF;
  const armOffset = (size - armThickness) * HALF;

  context.fillStyle = STAR_WHITE;
  context.beginPath();
  context.roundRect(
    armStart,
    armOffset,
    armLength,
    armThickness,
    HEALTH_PICKUP_VISUAL.CROSS_CORNER_RADIUS
  );
  context.roundRect(
    armOffset,
    armStart,
    armThickness,
    armLength,
    HEALTH_PICKUP_VISUAL.CROSS_CORNER_RADIUS
  );
  context.fill();
}

/** Back to front: soft glow, fading tail, then the hard-edged shell. */
function drawEnemyBullet(context: CanvasRenderingContext2D): void {
  const visual = ENEMY_BULLET_VISUAL;

  drawEnemyBulletGlow(context);

  for (const layer of visual.TAIL_LAYERS) {
    drawEnemyBulletTail(context, layer);
  }

  for (const layer of visual.SHELL_LAYERS) {
    drawEnemyBulletShell(context, layer);
  }
}

function drawEnemyBulletGlow(context: CanvasRenderingContext2D): void {
  const { CENTER_X, CENTER_Y, GLOW } = ENEMY_BULLET_VISUAL;
  const gradient = context.createRadialGradient(
    CENTER_X,
    CENTER_Y,
    0,
    CENTER_X,
    CENTER_Y,
    GLOW.RADIUS
  );

  gradient.addColorStop(GRADIENT_START, withAlpha(GLOW.COLOR, GLOW.ALPHA));
  gradient.addColorStop(GLOW.MID_STOP, withAlpha(GLOW.COLOR, GLOW.MID_ALPHA));
  gradient.addColorStop(GRADIENT_END, withAlpha(GLOW.COLOR, 0));
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(CENTER_X, CENTER_Y, GLOW.RADIUS, 0, FULL_CIRCLE_RADIANS);
  context.fill();
}

function drawEnemyBulletTail(
  context: CanvasRenderingContext2D,
  layer: EnemyBulletTailLayer
): void {
  const { CENTER_X, CENTER_Y, TAIL_ATTACH_OFFSET, TAIL_MID_WIDTH_RATIO } =
    ENEMY_BULLET_VISUAL;
  const tipX = CENTER_X - layer.length;
  const attachX = CENTER_X - TAIL_ATTACH_OFFSET;
  const middleX = (tipX + attachX) * HALF;
  const middleHalfWidth = layer.halfWidth * TAIL_MID_WIDTH_RATIO;
  const gradient = context.createLinearGradient(tipX, 0, attachX, 0);

  gradient.addColorStop(GRADIENT_START, withAlpha(layer.color, 0));
  gradient.addColorStop(GRADIENT_END, withAlpha(layer.color, layer.alpha));
  context.fillStyle = gradient;
  context.beginPath();
  context.moveTo(tipX, CENTER_Y);
  context.quadraticCurveTo(
    middleX,
    CENTER_Y - middleHalfWidth,
    attachX,
    CENTER_Y - layer.halfWidth
  );
  context.lineTo(attachX, CENTER_Y + layer.halfWidth);
  context.quadraticCurveTo(middleX, CENTER_Y + middleHalfWidth, tipX, CENTER_Y);
  context.fill();
}

function drawEnemyBulletShell(
  context: CanvasRenderingContext2D,
  layer: EnemyBulletShellLayer
): void {
  const visual = ENEMY_BULLET_VISUAL;
  const centerY = visual.CENTER_Y;
  const noseX = visual.CENTER_X + layer.noseLength;
  const noseCurveX =
    visual.CENTER_X + layer.noseLength * visual.SHELL_NOSE_CURVE_RATIO;
  const shoulderX = visual.CENTER_X - visual.SHELL_SHOULDER_OFFSET;
  const backX = visual.CENTER_X - layer.backLength;
  const backHalfWidth = layer.halfWidth * visual.SHELL_BACK_WIDTH_RATIO;

  context.fillStyle = layer.color;
  context.beginPath();
  context.moveTo(noseX, centerY);
  context.quadraticCurveTo(
    noseCurveX,
    centerY - layer.halfWidth,
    shoulderX,
    centerY - layer.halfWidth
  );
  context.lineTo(backX, centerY - backHalfWidth);
  context.lineTo(backX + layer.notchDepth, centerY);
  context.lineTo(backX, centerY + backHalfWidth);
  context.lineTo(shoulderX, centerY + layer.halfWidth);
  context.quadraticCurveTo(
    noseCurveX,
    centerY + layer.halfWidth,
    noseX,
    centerY
  );
  context.fill();
}

/** "#rrggbb" plus an alpha from 0 to 1, as a CSS "#rrggbbaa" colour. */
function withAlpha(hexColor: string, alpha: number): string {
  const alphaByte = Math.round(alpha * COLOR_BYTE_MAX)
    .toString(HEX_RADIX)
    .padStart(HEX_BYTE_LENGTH, "0");

  return `${hexColor}${alphaByte}`;
}

/**
 * XP pickup: a hard-edged faceted diamond. Everything else small on screen is
 * a soft round dot (stars, sparks), so a crisp angular shape reads instantly.
 * Drawn in white/grey so the game object can tint it.
 */
function drawGem(context: CanvasRenderingContext2D, size: number): void {
  const center = size * HALF;
  const halfWidth = center * GEM_WIDTH_RATIO;
  const halfHeight = center - GEM_OUTLINE_WIDTH;

  const tracePath = (): void => {
    context.beginPath();
    context.moveTo(center, center - halfHeight);
    context.lineTo(center + halfWidth, center);
    context.lineTo(center, center + halfHeight);
    context.lineTo(center - halfWidth, center);
    context.closePath();
  };

  tracePath();
  context.fillStyle = GEM_SHADE_COLOR;
  context.fill();

  // Lit upper-left facet.
  context.beginPath();
  context.moveTo(center, center - halfHeight);
  context.lineTo(center, center);
  context.lineTo(center - halfWidth, center);
  context.closePath();
  context.fillStyle = STAR_WHITE;
  context.fill();

  // Mid-tone upper-right facet.
  context.beginPath();
  context.moveTo(center, center - halfHeight);
  context.lineTo(center + halfWidth, center);
  context.lineTo(center, center);
  context.closePath();
  context.fillStyle = GEM_MID_COLOR;
  context.fill();

  tracePath();
  context.lineWidth = GEM_OUTLINE_WIDTH;
  context.lineJoin = "miter";
  context.strokeStyle = STAR_WHITE;
  context.stroke();
}

function drawStarField(
  context: CanvasRenderingContext2D,
  size: number,
  layer: StarLayerDefinition
): void {
  const random = Phaser.Math.RND;

  for (let starIndex = 0; starIndex < layer.starCount; starIndex += 1) {
    const x = random.realInRange(0, size);
    const y = random.realInRange(0, size);
    const radius = random.realInRange(layer.minRadius, layer.maxRadius);
    const alpha = random.realInRange(layer.minAlpha, layer.maxAlpha);
    context.globalAlpha = alpha;
    context.fillStyle = STAR_COLOR;
    context.beginPath();
    context.arc(x, y, radius, 0, FULL_CIRCLE_RADIANS);
    context.fill();
  }

  context.globalAlpha = 1;
}
