import Phaser from "phaser";
import { type ArenaBounds } from "./ArenaBounds";

/**
 * Shows the whole arena across the whole window.
 *
 * Phaser concept: the canvas is always as big as the window, and the camera's
 * zoom is how many canvas pixels one arena unit takes. `ArenaBounds` has the
 * window's shape, so one zoom fits both directions.
 */
export function fitCameraToArena(scene: Phaser.Scene, arenaBounds: ArenaBounds): void {
  const { width, height } = scene.scale;

  scene.cameras.main
    .setSize(width, height)
    .setZoom(width / arenaBounds.width)
    .centerOn(arenaBounds.width / 2, arenaBounds.height / 2);
}

/**
 * Writes the mouse position, in arena units, into `target`. Use this instead
 * of `pointer.x` (window pixels) or `pointer.worldX` (only refreshed when the
 * mouse moves, and shifted by camera shake).
 */
export function getPointerArenaPosition(
  scene: Phaser.Scene,
  target: Phaser.Math.Vector2
): Phaser.Math.Vector2 {
  const { zoom } = scene.cameras.main;
  const pointer = scene.input.activePointer;

  return target.set(pointer.x / zoom, pointer.y / zoom);
}
