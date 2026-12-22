import Phaser from "phaser";
import {
  FX_DEPTHS,
  FX_TEXTURE_KEYS,
  FX_TEXTURE_SIZES,
  LUNGE_TELEGRAPH_FX as FX
} from "../config/fx-config";

const { Clamp, Linear } = Phaser.Math;

type Flare = readonly [glow: Phaser.GameObjects.Image, core: Phaser.GameObjects.Image];

/**
 * A red spearhead on the floor that covers a lunge's path. It fills up while
 * the enemy aims, and the enemy goes when the filling reaches the tip.
 *
 * Phaser concept: everything sits in one Container at the enemy's position,
 * turned to face along the path. Inside it the path always runs straight
 * along x, so none of the drawing below needs any angles.
 */
export class LungeTelegraph {
  private readonly root: Phaser.GameObjects.Container;
  private readonly floor: Phaser.GameObjects.Graphics;
  private readonly lines: Phaser.GameObjects.Graphics;
  private readonly tipFlare: Flare;
  private readonly frontFlare: Flare;

  constructor(private readonly scene: Phaser.Scene) {
    this.floor = scene.add.graphics();
    this.lines = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    this.tipFlare = this.createFlare(FX.TIP_FLARE);
    this.frontFlare = this.createFlare(FX.FRONT_FLARE);
    this.root = scene.add
      .container(0, 0, [this.floor, this.lines, ...this.tipFlare, ...this.frontFlare])
      .setDepth(FX_DEPTHS.ENEMY_LUNGE_LANE)
      .setVisible(false);
  }

  /** `distance` is how far the enemy's centre still has to travel. */
  aim(
    x: number,
    y: number,
    angle: number,
    distance: number,
    radius: number,
    progress: number,
    elapsedMs: number
  ): void {
    const tip = distance + radius + FX.TIP_OVERSHOOT;
    const front = Linear(FX.FRONT_START, tip, progress);
    const shoulder = Math.max(0, front - FX.TIP_LENGTH);

    this.place(x, y, angle);
    this.root.setAlpha(Phaser.Math.Easing.Cubic.Out(Clamp(elapsedMs / FX.FADE_IN_MS, 0, 1)));
    this.fillSpear(tip, radius, FX.LANE_ALPHA);
    this.fillSpear(front, radius, FX.FILL_ALPHA);
    this.outlineSpear(tip, radius);
    this.strokeNeon(FX.FRONT_LINE_SCALE, () => {
      this.lines.moveTo(shoulder, -radius).lineTo(front, 0).lineTo(shoulder, radius);
    });
    this.moveFlare(this.tipFlare, tip);
    this.moveFlare(this.frontFlare, front);
  }

  /** The enemy is on its way: the whole path is lit and shrinks ahead of it. */
  launch(
    x: number,
    y: number,
    angle: number,
    distance: number,
    radius: number,
    elapsedMs: number
  ): void {
    const tip = distance + radius + FX.TIP_OVERSHOOT;
    const flash = FX.LAUNCH_ALPHA * Clamp(1 - elapsedMs / FX.LAUNCH_MS, 0, 1);

    this.place(x, y, angle);
    this.root.setAlpha(1);
    this.fillSpear(tip, radius, FX.LANE_ALPHA + flash);
    this.fillSpear(tip, radius, FX.FILL_ALPHA);
    this.outlineSpear(tip, radius);
    this.moveFlare(this.tipFlare, tip);
    this.frontFlare.forEach((image) => image.setVisible(false));
  }

  /** Called every frame after the lunge. The last shape stays and fades out. */
  fadeOut(delta: number): void {
    if (!this.root.visible) return;
    this.root.setAlpha(Math.max(0, this.root.alpha - delta / FX.FADE_OUT_MS));
    if (this.root.alpha === 0) this.hide();
  }

  hide(): void {
    this.root.setVisible(false);
  }

  destroy(): void {
    this.root.destroy();
  }

  private place(x: number, y: number, angle: number): void {
    this.floor.clear();
    this.lines.clear();
    this.root.setPosition(x, y).setRotation(angle).setVisible(true);
  }

  /** Red floor, brighter towards both long edges, like light from the lines. */
  private fillSpear(tip: number, halfWidth: number, alpha: number): void {
    const edge = alpha * FX.EDGE_BRIGHTNESS;
    const middle = alpha * FX.MIDDLE_BRIGHTNESS;
    const inner = halfWidth * FX.MIDDLE_WIDTH_RATIO;

    for (const side of [-1, 1]) {
      this.fillBand(tip, halfWidth, 0, middle, inner * side, middle);
      this.fillBand(tip, halfWidth, inner * side, middle, halfWidth * side, edge);
    }
  }

  /** The part of the spear between two heights, as two triangles. */
  private fillBand(
    tip: number,
    halfWidth: number,
    fromY: number,
    fromAlpha: number,
    toY: number,
    toAlpha: number
  ): void {
    const shoulder = Math.max(0, tip - FX.TIP_LENGTH);
    const fromX = Linear(tip, shoulder, Math.abs(fromY) / halfWidth);
    const toX = Linear(tip, shoulder, Math.abs(toY) / halfWidth);
    const color = FX.FLOOR_COLOR;

    // Each corner of a triangle takes its own alpha, in the order given here.
    this.floor
      .fillGradientStyle(color, color, color, color, fromAlpha, fromAlpha, toAlpha, toAlpha)
      .fillTriangle(0, fromY, fromX, fromY, 0, toY)
      .fillGradientStyle(color, color, color, color, fromAlpha, toAlpha, toAlpha, toAlpha)
      .fillTriangle(fromX, fromY, toX, toY, 0, toY);
  }

  private outlineSpear(tip: number, halfWidth: number): void {
    const shoulder = Math.max(0, tip - FX.TIP_LENGTH);

    this.strokeNeon(1, () => {
      this.lines
        .moveTo(0, -halfWidth)
        .lineTo(shoulder, -halfWidth)
        .lineTo(tip, 0)
        .lineTo(shoulder, halfWidth)
        .lineTo(0, halfWidth)
        .closePath();
    });
  }

  /** A thin hot line with a soft bloom: the same path, stroked wide to narrow. */
  private strokeNeon(scale: number, trace: () => void): void {
    for (const { width, color, alpha } of FX.LINE_LAYERS) {
      this.lines.lineStyle(width * scale, color, alpha).beginPath();
      trace();
      this.lines.strokePath();
    }
  }

  private createFlare({ radius, alpha }: { radius: number; alpha: number }): Flare {
    const add = (size: number, color: number): Phaser.GameObjects.Image =>
      this.scene.add
        .image(0, 0, FX_TEXTURE_KEYS.GLOW)
        .setTint(color)
        .setAlpha(alpha)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale((size * 2) / FX_TEXTURE_SIZES.GLOW);

    return [add(radius, FX.LINE_COLOR), add(radius * FX.FLARE_CORE_RATIO, FX.CORE_COLOR)];
  }

  private moveFlare(flare: Flare, x: number): void {
    for (const image of flare) image.setX(x).setVisible(true);
  }
}
