import Phaser from "phaser";
import {
  ARENA_AREA,
  ARENA_BASE_HEIGHT,
  ARENA_BASE_WIDTH
} from "../config/arena-config";

type ClampedCirclePosition = {
  x: number;
  y: number;
};

/**
 * The play area, in arena units. It takes the window's shape, so it always
 * fills the window, but its area never changes: a bigger window makes the
 * picture bigger and never gives the player more room.
 */
export class ArenaBounds {
  private readonly clampedCirclePosition: ClampedCirclePosition = { x: 0, y: 0 };
  private currentWidth: number = ARENA_BASE_WIDTH;
  private currentHeight: number = ARENA_BASE_HEIGHT;

  get width(): number {
    return this.currentWidth;
  }

  get height(): number {
    return this.currentHeight;
  }

  matchShape(windowWidth: number, windowHeight: number): void {
    this.currentWidth = Math.sqrt((ARENA_AREA * windowWidth) / windowHeight);
    this.currentHeight = ARENA_AREA / this.currentWidth;
  }

  containsWithPadding(x: number, y: number, padding: number): boolean {
    return (
      x >= -padding &&
      x <= this.width + padding &&
      y >= -padding &&
      y <= this.height + padding
    );
  }

  /** How far a circle can travel in a direction before it touches a wall. */
  distanceToWall(
    x: number,
    y: number,
    directionX: number,
    directionY: number,
    radius: number
  ): number {
    return Math.min(
      travelToEdge(x, directionX, radius, this.width - radius),
      travelToEdge(y, directionY, radius, this.height - radius)
    );
  }

  clampCircle(x: number, y: number, radius: number): ClampedCirclePosition {
    this.clampedCirclePosition.x = Phaser.Math.Clamp(x, radius, this.width - radius);
    this.clampedCirclePosition.y = Phaser.Math.Clamp(y, radius, this.height - radius);

    return this.clampedCirclePosition;
  }
}

function travelToEdge(position: number, direction: number, min: number, max: number): number {
  if (direction === 0) return Infinity;

  return Math.max(0, ((direction > 0 ? max : min) - position) / direction);
}
