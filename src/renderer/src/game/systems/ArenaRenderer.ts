import Phaser from "phaser";
import {
  ARENA_BORDER_ALPHA,
  ARENA_BORDER_COLOR,
  ARENA_BORDER_WIDTH,
  BACKDROP_FOCUS_FOLLOW_RATE,
  BACKDROP_MAX_DELTA_MS,
  GRID_ALPHA,
  GRID_COLOR,
  GRID_LINE_WIDTH,
  GRID_SPACING,
  STAR_LAYERS,
  type StarLayerDefinition
} from "../config/arena-config";
import { FX_DEPTHS } from "../config/fx-config";
import { MILLISECONDS_PER_SECOND } from "../config/time-config";
import { ensureFxTextures, ensureStarTexture } from "../fx/fx-textures";
import { ArenaBounds } from "./ArenaBounds";
import { type GameplayController } from "./GameplayController";

const HALF = 0.5;

type StarLayerView = {
  definition: StarLayerDefinition;
  sprite: Phaser.GameObjects.TileSprite;
  driftX: number;
  driftY: number;
};

/**
 * Draws the space backdrop: three parallax star layers and a faint arena grid.
 * Deliberately monochrome, so the only saturated colors on screen are things
 * the player must react to.
 *
 * It is owned by the scene (not by a play session), so it keeps animating
 * behind the React menus too.
 *
 * Performance notes:
 * - Each star layer is ONE TileSprite. Scrolling only changes `tilePosition`,
 *   which is a uniform update on the GPU; no per-star objects exist.
 */
export class ArenaRenderer implements GameplayController {
  private readonly guide: Phaser.GameObjects.Graphics;
  private readonly starLayers: StarLayerView[] = [];
  private focusX = 0;
  private focusY = 0;
  private targetFocusX = 0;
  private targetFocusY = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly arenaBounds: ArenaBounds
  ) {
    ensureFxTextures(scene);

    for (const layerDefinition of Object.values(STAR_LAYERS)) {
      this.starLayers.push(this.createStarLayer(layerDefinition));
    }

    this.guide = scene.add.graphics();
    this.guide.setDepth(FX_DEPTHS.BACKDROP_GRID);
    this.resetFocus();
    this.focusX = this.targetFocusX;
    this.focusY = this.targetFocusY;
    this.draw();
  }

  /** Point the parallax should react to, usually the player ship. */
  setFocus(x: number, y: number): void {
    this.targetFocusX = x;
    this.targetFocusY = y;
  }

  resetFocus(): void {
    this.setFocus(this.arenaBounds.width * HALF, this.arenaBounds.height * HALF);
  }

  draw(): void {
    const arenaWidth = this.arenaBounds.width;
    const arenaHeight = this.arenaBounds.height;

    for (const layer of this.starLayers) {
      layer.sprite.setSize(arenaWidth, arenaHeight);
    }

    this.guide.clear();
    this.guide.lineStyle(GRID_LINE_WIDTH, GRID_COLOR, GRID_ALPHA);

    for (let x = 0; x <= arenaWidth; x += GRID_SPACING) {
      this.guide.lineBetween(x, 0, x, arenaHeight);
    }

    for (let y = 0; y <= arenaHeight; y += GRID_SPACING) {
      this.guide.lineBetween(0, y, arenaWidth, y);
    }

    this.guide.lineStyle(ARENA_BORDER_WIDTH, ARENA_BORDER_COLOR, ARENA_BORDER_ALPHA);
    this.guide.strokeRect(0, 0, arenaWidth, arenaHeight);
  }

  update(delta: number): void {
    const clampedDelta = Math.min(delta, BACKDROP_MAX_DELTA_MS);
    const deltaSeconds = clampedDelta / MILLISECONDS_PER_SECOND;
    const centerX = this.arenaBounds.width * HALF;
    const centerY = this.arenaBounds.height * HALF;
    // Frame-rate independent smoothing: same feel at 60 or 144 fps.
    const followAmount = 1 - Math.exp(-BACKDROP_FOCUS_FOLLOW_RATE * deltaSeconds);

    this.focusX += (this.targetFocusX - this.focusX) * followAmount;
    this.focusY += (this.targetFocusY - this.focusY) * followAmount;

    const focusOffsetX = this.focusX - centerX;
    const focusOffsetY = this.focusY - centerY;

    for (const layer of this.starLayers) {
      layer.driftX += layer.definition.driftX * deltaSeconds;
      layer.driftY -= layer.definition.driftY * deltaSeconds;
      layer.sprite.setTilePosition(
        layer.driftX + focusOffsetX * layer.definition.parallax,
        layer.driftY + focusOffsetY * layer.definition.parallax
      );
    }
  }

  destroy(): void {
    this.guide.destroy();

    for (const layer of this.starLayers) {
      layer.sprite.destroy();
    }

    this.starLayers.length = 0;
  }

  private createStarLayer(definition: StarLayerDefinition): StarLayerView {
    ensureStarTexture(this.scene, definition);

    const sprite = this.scene.add.tileSprite(
      0,
      0,
      this.arenaBounds.width,
      this.arenaBounds.height,
      definition.textureKey
    );

    sprite.setOrigin(0, 0);
    sprite.setDepth(FX_DEPTHS.BACKDROP_STARS);
    sprite.setBlendMode(Phaser.BlendModes.ADD);

    return { definition, sprite, driftX: 0, driftY: 0 };
  }
}
