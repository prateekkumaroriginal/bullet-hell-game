import Phaser from "phaser";
import {
  ENEMY_HEAT_FX as FX,
  FX_DEPTHS,
  FX_TEXTURE_KEYS,
  FX_TEXTURE_SIZES
} from "../config/fx-config";

const { Clamp, Linear } = Phaser.Math;
const RED_SHIFT = 16;
const GREEN_SHIFT = 8;
const CHANNEL_MASK = 0xff;
const WHITE = 0xffffff;

/**
 * Heats an enemy's hull in its own colour: while it arrives, while it cools
 * down afterwards, and as a flash right before it lunges.
 *
 * Phaser concept: this is a second image of the same animation frame, drawn
 * on top with tint mode FILL, which paints the whole shape in one flat colour.
 * Fading that image in and out looks like the ship itself starts to glow.
 */
export class EnemyHeat {
  private readonly hull: Phaser.GameObjects.Image;
  private readonly halo: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene) {
    this.hull = scene.add
      .image(0, 0, FX_TEXTURE_KEYS.GLOW)
      .setTintMode(Phaser.TintModes.FILL)
      .setDepth(FX_DEPTHS.ENEMY_HEAT)
      .setVisible(false);
    this.halo = scene.add
      .image(0, 0, FX_TEXTURE_KEYS.GLOW)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(FX_DEPTHS.ENEMY_HEAT_HALO)
      .setVisible(false);
  }

  /** The arrival warning. `progress` runs from 0 to 1, when the enemy is solid. */
  warmUp(ship: Phaser.GameObjects.Sprite, color: number, progress: number): void {
    const reach = Linear(FX.HALO_SCALE_START, FX.HALO_SCALE_END, progress);

    this.halo
      .setPosition(ship.x, ship.y)
      .setTint(color)
      .setAlpha(FX.HALO_ALPHA * progress)
      .setScale((ship.displayWidth * reach) / FX_TEXTURE_SIZES.GLOW)
      .setVisible(true);
    this.paint(
      ship,
      color,
      Linear(FX.WARM_ALPHA_START, FX.WARM_ALPHA_END, progress),
      progress ** FX.HOT_EXPONENT
    );
  }

  /** Lets go of the heat once the enemy is solid. */
  coolDown(ship: Phaser.GameObjects.Sprite, color: number, elapsedMs: number): void {
    this.halo.setVisible(false);
    this.paint(
      ship,
      color,
      Clamp(1 - elapsedMs / FX.COOL_MS, 0, 1),
      Clamp(1 - elapsedMs / FX.HOT_COOL_MS, 0, 1)
    );
  }

  flash(ship: Phaser.GameObjects.Sprite, color: number, alpha: number): void {
    this.halo.setVisible(false);
    this.paint(ship, color, 0, alpha);
  }

  hide(): void {
    if (this.hull.visible) this.hull.setVisible(false);
    if (this.halo.visible) this.halo.setVisible(false);
  }

  destroy(): void {
    this.hull.destroy();
    this.halo.destroy();
  }

  /**
   * One image stands in for two stacked layers, the enemy's colour with a
   * hotter one on top. `alpha` and the colour are what those two would add up to.
   */
  private paint(
    ship: Phaser.GameObjects.Sprite,
    color: number,
    warmAlpha: number,
    hotAlpha: number
  ): void {
    const alpha = 1 - (1 - warmAlpha) * (1 - hotAlpha);

    if (alpha <= 0) {
      this.hull.setVisible(false);
      return;
    }

    this.hull
      .setTexture(ship.texture.key, ship.frame.name)
      .setPosition(ship.x, ship.y)
      .setRotation(ship.rotation)
      .setScale(ship.scaleX, ship.scaleY)
      .setTint(mixColors(color, WHITE, (FX.HOT_WHITENESS * hotAlpha) / alpha))
      .setAlpha(alpha)
      .setVisible(true);
  }
}

function mixColors(from: number, to: number, share: number): number {
  const mix = (shift: number): number =>
    Math.round(
      Linear((from >> shift) & CHANNEL_MASK, (to >> shift) & CHANNEL_MASK, share)
    ) << shift;

  return mix(RED_SHIFT) | mix(GREEN_SHIFT) | mix(0);
}
