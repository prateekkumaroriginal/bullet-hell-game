import Phaser from "phaser";
import { FX_DEPTHS, FX_TEXTURE_KEYS } from "../config/fx-config";
import {
  ORBITAL_ANGULAR_SPEED_RADIANS_PER_MS,
  ORBITAL_DAMAGE,
  ORBITAL_HIT_COOLDOWN_MS,
  ORBITAL_HIT_RADIUS,
  ORBITAL_ORBIT_RADIUS,
  ORBITAL_VISUAL
} from "../config/orbital-config";
import {
  SKILL_MAX_STACK_COUNT,
  type SkillRuntimeModifiers
} from "../config/skill-config";
import { ensureFxTextures } from "../fx/fx-textures";
import { type EnemyController } from "./EnemyController";
import { type EnemyDeathDrop } from "./EnemyPool";
import { type GameplayController } from "./GameplayController";
import { type PlayerGameObject } from "./PlayerController";

const FULL_CIRCLE_RADIANS = Math.PI * 2;

type Orbital = {
  glowView: Phaser.GameObjects.Image;
  coreView: Phaser.GameObjects.Image;
  x: number;
  y: number;
};

/**
 * Drones that circle the ship. The number in flight follows the
 * `orbitalCount` skill stat, so learning the skill needs no setup call: the
 * next frame simply shows one more drone.
 *
 * Every drone the skill can ever grant is created up front and hidden, the
 * same pooling idea as bullets, so a level-up never creates game objects.
 */
export class OrbitalController implements GameplayController {
  private readonly orbitals: Orbital[] = [];
  private orbitAngle = 0;
  private activeCount = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly getPlayer: () => PlayerGameObject,
    private readonly getSkillModifiers: () => SkillRuntimeModifiers
  ) {
    ensureFxTextures(scene);

    for (let index = 0; index < SKILL_MAX_STACK_COUNT; index += 1) {
      this.orbitals.push(this.createOrbital());
    }
  }

  get views(): readonly Orbital[] {
    return this.orbitals;
  }

  update(delta: number): void {
    const player = this.getPlayer();
    const count = Math.min(
      this.orbitals.length,
      this.getSkillModifiers().orbitalCount
    );

    this.orbitAngle =
      (this.orbitAngle + delta * ORBITAL_ANGULAR_SPEED_RADIANS_PER_MS) %
      FULL_CIRCLE_RADIANS;
    this.activeCount = count;

    for (let index = 0; index < this.orbitals.length; index += 1) {
      const orbital = this.orbitals[index];
      const isActive = index < count;

      orbital.glowView.setVisible(isActive);
      orbital.coreView.setVisible(isActive);

      if (!isActive) {
        continue;
      }

      // Drones share the circle evenly, so two sit opposite, three in a triangle.
      const angle = this.orbitAngle + (index / count) * FULL_CIRCLE_RADIANS;

      orbital.x = player.x + Math.cos(angle) * ORBITAL_ORBIT_RADIUS;
      orbital.y = player.y + Math.sin(angle) * ORBITAL_ORBIT_RADIUS;
      orbital.glowView.setPosition(orbital.x, orbital.y);
      orbital.coreView.setPosition(orbital.x, orbital.y);
    }
  }

  /** Damages enemies the drones touch. Kills are added to `deathDrops`. */
  resolveEnemyHits(
    enemyController: EnemyController,
    deathDrops: EnemyDeathDrop[]
  ): void {
    for (let index = 0; index < this.activeCount; index += 1) {
      const orbital = this.orbitals[index];

      enemyController.resolveContactHits(
        orbital.x,
        orbital.y,
        ORBITAL_HIT_RADIUS,
        ORBITAL_DAMAGE,
        ORBITAL_HIT_COOLDOWN_MS,
        deathDrops
      );
    }
  }

  /** Hides every drone, for when the ship itself is gone. */
  hide(): void {
    this.activeCount = 0;

    for (const orbital of this.orbitals) {
      orbital.glowView.setVisible(false);
      orbital.coreView.setVisible(false);
    }
  }

  destroy(): void {
    for (const orbital of this.orbitals) {
      orbital.glowView.destroy();
      orbital.coreView.destroy();
    }

    this.orbitals.length = 0;
    this.activeCount = 0;
  }

  private createOrbital(): Orbital {
    const glowView = this.scene.add.image(0, 0, FX_TEXTURE_KEYS.GLOW);
    const coreView = this.scene.add.image(0, 0, FX_TEXTURE_KEYS.SPARK);

    glowView.setTint(ORBITAL_VISUAL.COLOR);
    glowView.setScale(ORBITAL_VISUAL.GLOW_SCALE);
    glowView.setAlpha(ORBITAL_VISUAL.GLOW_ALPHA);
    glowView.setBlendMode(Phaser.BlendModes.ADD);
    glowView.setDepth(FX_DEPTHS.BULLETS);
    glowView.setVisible(false);
    coreView.setTint(ORBITAL_VISUAL.CORE_COLOR);
    coreView.setScale(ORBITAL_VISUAL.CORE_SCALE);
    coreView.setBlendMode(Phaser.BlendModes.ADD);
    coreView.setDepth(FX_DEPTHS.BULLETS);
    coreView.setVisible(false);

    return { glowView, coreView, x: 0, y: 0 };
  }
}
