import Phaser from "phaser";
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
import { getPointerArenaPosition } from "./arena-view";

export class AimController implements GameplayController {
  private readonly aimDirection = new Phaser.Math.Vector2();
  private readonly aimPoint = new Phaser.Math.Vector2();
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
    this.drawReticle();

    if (this.aimDirection.lengthSq() === 0) {
      return;
    }

    this.aimDirection.normalize();
    player.setRotation(
      this.aimDirection.angle() + PLAYER_SPRITE_FORWARD_ROTATION_OFFSET_RADIANS,
    );
    this.aimGuide.fillStyle(AIM_GUIDE_COLOR, AIM_GUIDE_ALPHA);
    this.drawDottedAimGuide(player);
  }

  destroy(): void {
    this.aimGuide.destroy();
  }

  updateAimDirection(): void {
    const player = this.getPlayer();

    getPointerArenaPosition(this.scene, this.aimPoint);
    this.aimDirection.set(this.aimPoint.x - player.x, this.aimPoint.y - player.y);
  }

  /**
   * The OS cursor is hidden during play (see GameCanvas), so we draw our own
   * reticle at the pointer. It is redrawn each frame on the same Graphics
   * object as the aim dots, so it costs no extra game objects.
   */
  private drawReticle(): void {
    const { x, y } = this.aimPoint;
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
