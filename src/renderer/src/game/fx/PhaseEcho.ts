import Phaser from "phaser";
import { FX_DEPTHS, FX_TEXTURE_KEYS, PHASE_ECHO as FX } from "../config/fx-config";
import { PLAYER_DASH, PLAYER_DISPLAY_SIZE } from "../config/player-config";

/** A fixed pool of silver silhouettes. Trail direction is independent of aim. */
export class PhaseEcho {
  private readonly samples;
  private direction = 0;
  private elapsed = 0;
  private previousX = 0;
  private previousY = 0;
  private active = false;

  constructor(scene: Phaser.Scene) {
    const image = (key: string) =>
      scene.add
        .image(0, 0, key)
        .setDepth(FX_DEPTHS.THRUSTER)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false);

    this.samples = FX.SILVER.map((color, index) => ({
      time: index * FX.INTERVAL_MS,
      wake: image(FX_TEXTURE_KEYS.WAKE)
        .setTint(FX.WAKE_COLOR)
        .setDisplaySize(FX.WAKE_SIZE, FX.WAKE_SIZE),
      ship: image(FX_TEXTURE_KEYS.ECHO)
        .setTint(color)
        .setDisplaySize(PLAYER_DISPLAY_SIZE, PLAYER_DISPLAY_SIZE)
    }));
  }

  start(x: number, y: number): void {
    if (this.active) this.clear();
    this.previousX = x;
    this.previousY = y;
    this.elapsed = 0;
    this.active = true;
  }

  update(player: Phaser.GameObjects.Image, delta: number): void {
    if (!this.active || delta <= 0) return;

    const before = this.elapsed;
    this.elapsed += delta;
    const dx = player.x - this.previousX;
    const dy = player.y - this.previousY;
    if (before === 0) this.direction = Math.atan2(dy, dx);

    // A slow frame may cross several sample times. Interpolate along the actual
    // movement so each copy lands at its own position, even on the final step.
    const step = Math.min(delta, PLAYER_DASH.DURATION_MS - before);
    let previous: Phaser.GameObjects.Image | undefined;
    for (const sample of this.samples) {
      const age = this.elapsed - sample.time;
      if (age < 0) break;
      const { ship, wake } = sample;
      if (!ship.visible && sample.time >= before && step > 0) {
        const t = (sample.time - before) / step;
        const x = this.previousX + dx * t;
        const y = this.previousY + dy * t;
        // A wall can stop movement before the dash timer runs out.
        if (
          previous &&
          Phaser.Math.Distance.Squared(previous.x, previous.y, x, y) < FX.MIN_SPACING_PX ** 2
        )
          continue;
        ship.setPosition(x, y).setRotation(player.rotation).setVisible(true);
        wake.setPosition(x, y).setRotation(this.direction);
      }
      if (!ship.visible) continue;
      previous = ship;
      const fade = Math.max(0, 1 - age / FX.FADE_MS);
      ship.setVisible(fade > 0).setAlpha(FX.ALPHA * fade);
      wake.setVisible(fade > 0).setAlpha(FX.WAKE_ALPHA * fade);
    }
    this.previousX = player.x;
    this.previousY = player.y;

    this.active = this.elapsed < this.samples[this.samples.length - 1].time + FX.FADE_MS;
  }

  clear(): void {
    this.active = false;
    for (const { ship, wake } of this.samples) {
      ship.setVisible(false);
      wake.setVisible(false);
    }
  }

  destroy(): void {
    for (const { ship, wake } of this.samples) {
      ship.destroy();
      wake.destroy();
    }
  }
}
