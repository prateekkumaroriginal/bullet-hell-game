import Phaser from "phaser";
import { FLIGHT } from "../config/flight-config";
import {
  AIM_GUIDE_ALPHA,
  AIM_GUIDE_COLOR,
  AIM_GUIDE_DOT_RADIUS,
  AIM_GUIDE_DOT_SPACING,
  AIM_GUIDE_LENGTH,
  AIM_GUIDE_START_OFFSET,
} from "../config/aim-config";
import { FX_DEPTHS, RETICLE_FX } from "../config/fx-config";
import { PLAYER_SPRITE_FORWARD_ROTATION_OFFSET_RADIANS } from "../config/player-config";
import { type GameplayController } from "./GameplayController";
import { type PlayerGameObject } from "./PlayerController";

export class AimController implements GameplayController {
  flightAim?: Readonly<{ x: number; y: number }>;
  private readonly aimDirection = new Phaser.Math.Vector2();
  private readonly aimGuide: Phaser.GameObjects.Graphics;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly getPlayer: () => PlayerGameObject,
  ) {
    this.aimGuide = scene.add.graphics();
    this.aimGuide.setDepth(FX_DEPTHS.RETICLE);
  }

  get direction(): Phaser.Math.Vector2 {
    return this.aimDirection;
  }

  update(_: number): void {
    const player = this.getPlayer();

    this.aimGuide.clear();
    this.updateAimDirection();
    if (!this.flightAim) {
      this.drawReticle();
      this.drawAltitude(player);
    }

    if (this.aimDirection.lengthSq() === 0) {
      return;
    }

    this.aimDirection.normalize();
    player.setRotation(
      this.aimDirection.angle() + PLAYER_SPRITE_FORWARD_ROTATION_OFFSET_RADIANS,
    );
    if (this.flightAim) return;
    this.aimGuide.fillStyle(AIM_GUIDE_COLOR, AIM_GUIDE_ALPHA);
    this.drawDottedAimGuide(player);
  }

  destroy(): void {
    this.aimGuide.destroy();
  }

  updateAimDirection(): void {
    if (this.flightAim) {
      this.aimDirection.set(this.flightAim.x, this.flightAim.y);
      return;
    }
    const player = this.getPlayer();
    const pointer = this.scene.input.activePointer;

    this.aimDirection.set(pointer.worldX - player.x, pointer.worldY - player.y);
  }

  /**
   * The OS cursor is hidden during play (see GameCanvas), so we draw our own
   * reticle at the pointer. It is redrawn each frame on the same Graphics
   * object as the aim dots, so it costs no extra game objects.
   */
  private drawReticle(): void {
    const pointer = this.scene.input.activePointer;
    const x = pointer.worldX;
    const y = pointer.worldY;
    const innerTick = RETICLE_FX.RADIUS - RETICLE_FX.TICK_GAP;
    const outerTick = RETICLE_FX.RADIUS + RETICLE_FX.TICK_LENGTH;

    this.aimGuide.lineStyle(RETICLE_FX.LINE_WIDTH, RETICLE_FX.ACCENT_COLOR, RETICLE_FX.ALPHA);
    this.aimGuide.strokeCircle(x, y, RETICLE_FX.RADIUS);
    this.aimGuide.lineStyle(RETICLE_FX.LINE_WIDTH, RETICLE_FX.COLOR, RETICLE_FX.ALPHA);
    this.aimGuide.lineBetween(x - outerTick, y, x - innerTick, y);
    this.aimGuide.lineBetween(x + innerTick, y, x + outerTick, y);
    this.aimGuide.lineBetween(x, y - outerTick, x, y - innerTick);
    this.aimGuide.lineBetween(x, y + innerTick, x, y + outerTick);
    this.aimGuide.fillStyle(RETICLE_FX.COLOR, RETICLE_FX.ALPHA);
    this.aimGuide.fillCircle(x, y, RETICLE_FX.CENTER_DOT_RADIUS);
  }

  private drawAltitude(player: PlayerGameObject): void {
    const side = player.x + FLIGHT.gaugeOffset + FLIGHT.gaugeTick > this.scene.scale.width ? -1 : 1;
    const x = player.x + side * FLIGHT.gaugeOffset;
    const y = Phaser.Math.Clamp(
      player.y, FLIGHT.gaugeHalfHeight, this.scene.scale.height - FLIGHT.gaugeHalfHeight
    );
    const tick = y - player.z / FLIGHT.ceiling * FLIGHT.gaugeHalfHeight;
    this.aimGuide.lineStyle(FLIGHT.gaugeWidth, FLIGHT.gaugeColor, FLIGHT.gaugeAlpha);
    this.aimGuide.lineBetween(x, y - FLIGHT.gaugeHalfHeight, x, y + FLIGHT.gaugeHalfHeight);
    this.aimGuide.lineBetween(x - FLIGHT.gaugeTick, y, x + FLIGHT.gaugeTick, y);
    this.aimGuide.fillStyle(RETICLE_FX.ACCENT_COLOR);
    this.aimGuide.fillCircle(x, tick, FLIGHT.gaugeTick);
    // Keep the damage core visible when flying beneath a larger hull.
    if (player.visible) this.aimGuide.fillCircle(player.x, player.y, FLIGHT.coreRadius);
  }

  private drawDottedAimGuide(player: PlayerGameObject): void {
    for (
      let distance = AIM_GUIDE_START_OFFSET;
      distance < AIM_GUIDE_LENGTH;
      distance += AIM_GUIDE_DOT_SPACING
    ) {
      this.aimGuide.fillCircle(
        player.x + this.aimDirection.x * distance,
        player.y + this.aimDirection.y * distance,
        AIM_GUIDE_DOT_RADIUS,
      );
    }
  }
}
