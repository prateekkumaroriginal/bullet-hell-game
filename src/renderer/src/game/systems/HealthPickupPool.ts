import Phaser from "phaser";
import { COLLISION_CATEGORIES, canCollide } from "../config/collision-config";
import { FX_DEPTHS, FX_TEXTURE_KEYS } from "../config/fx-config";
import {
  HEALTH_PICKUP_ATTRACT_RADIUS,
  HEALTH_PICKUP_ATTRACT_SPEED,
  HEALTH_PICKUP_COLLECT_RADIUS,
  HEALTH_PICKUP_EXPIRY_WARNING_MS,
  HEALTH_PICKUP_HEAL_AMOUNT,
  HEALTH_PICKUP_LIFETIME_MS,
  HEALTH_PICKUP_POOL_SIZE,
  HEALTH_PICKUP_VISUAL
} from "../config/health-pickup-config";
import { MILLISECONDS_PER_SECOND } from "../config/time-config";
import { type CombatFeedback } from "../fx/combat-feedback";
import { ensureFxTextures } from "../fx/fx-textures";
import { type GameplayController } from "./GameplayController";
import { type PlayerController } from "./PlayerController";

type HealthPickup = {
  glowView: Phaser.GameObjects.Image;
  crossView: Phaser.GameObjects.Image;
  poolIndex: number;
  x: number;
  y: number;
  ageMs: number;
};

/**
 * Repair pickups dropped by destroyed enemies.
 *
 * Phaser concept: this is the same object pool pattern as the bullets and the
 * experience gems. Every pickup is created once, hidden, and reused, so a kill
 * never allocates or destroys game objects mid-fight.
 */
export class HealthPickupPool implements GameplayController {
  private readonly pickups: HealthPickup[];
  private readonly activePickups: HealthPickup[] = [];
  private readonly freePickupIndexes: number[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly feedback: CombatFeedback
  ) {
    ensureFxTextures(scene);
    this.pickups = Array.from({ length: HEALTH_PICKUP_POOL_SIZE }, (_, index) =>
      this.createPickup(index)
    );

    for (const pickup of this.pickups) {
      this.freePickupIndexes.push(pickup.poolIndex);
    }
  }

  get active(): readonly HealthPickup[] {
    return this.activePickups;
  }

  /** Does nothing when every pickup is already in the arena. */
  spawn(x: number, y: number): void {
    const pickupIndex = this.freePickupIndexes.pop();

    if (pickupIndex === undefined) {
      return;
    }

    const pickup = this.pickups[pickupIndex];

    pickup.x = x;
    pickup.y = y;
    pickup.ageMs = 0;
    this.syncView(pickup);
    this.setVisible(pickup, true);
    this.activePickups.push(pickup);
  }

  update(delta: number): void {
    for (
      let pickupIndex = this.activePickups.length - 1;
      pickupIndex >= 0;
      pickupIndex -= 1
    ) {
      const pickup = this.activePickups[pickupIndex];

      pickup.ageMs += delta;

      if (pickup.ageMs >= HEALTH_PICKUP_LIFETIME_MS) {
        this.deactivate(pickupIndex);
        continue;
      }

      this.syncView(pickup);
    }
  }

  /** Pulls nearby pickups toward the ship and heals it on contact. */
  resolvePlayerCollection(playerController: PlayerController, delta: number): void {
    if (!canCollide(COLLISION_CATEGORIES.PICKUP, COLLISION_CATEGORIES.PLAYER)) {
      return;
    }

    const player = playerController.gameObject;
    const collectDistanceSquared =
      HEALTH_PICKUP_COLLECT_RADIUS * HEALTH_PICKUP_COLLECT_RADIUS;
    const attractDistanceSquared =
      HEALTH_PICKUP_ATTRACT_RADIUS * HEALTH_PICKUP_ATTRACT_RADIUS;
    const attractStep =
      HEALTH_PICKUP_ATTRACT_SPEED * (delta / MILLISECONDS_PER_SECOND);

    for (
      let pickupIndex = this.activePickups.length - 1;
      pickupIndex >= 0;
      pickupIndex -= 1
    ) {
      const pickup = this.activePickups[pickupIndex];
      const toPlayerX = player.x - pickup.x;
      const toPlayerY = player.y - pickup.y;
      const distanceSquared = toPlayerX * toPlayerX + toPlayerY * toPlayerY;

      if (distanceSquared <= collectDistanceSquared) {
        playerController.heal(HEALTH_PICKUP_HEAL_AMOUNT);
        this.feedback.healthCollected(player.x, player.y);
        this.deactivate(pickupIndex);
        continue;
      }

      if (distanceSquared > attractDistanceSquared) {
        continue;
      }

      const distance = Math.sqrt(distanceSquared);

      pickup.x += (toPlayerX / distance) * attractStep;
      pickup.y += (toPlayerY / distance) * attractStep;
    }
  }

  destroy(): void {
    for (const pickup of this.pickups) {
      pickup.glowView.destroy();
      pickup.crossView.destroy();
    }

    this.activePickups.length = 0;
    this.freePickupIndexes.length = 0;
  }

  private createPickup(poolIndex: number): HealthPickup {
    const glowView = this.scene.add.image(0, 0, FX_TEXTURE_KEYS.GLOW);
    const crossView = this.scene.add.image(0, 0, FX_TEXTURE_KEYS.CROSS);

    glowView.setTint(HEALTH_PICKUP_VISUAL.GLOW_COLOR);
    glowView.setScale(HEALTH_PICKUP_VISUAL.GLOW_SCALE);
    glowView.setBlendMode(Phaser.BlendModes.ADD);
    glowView.setDepth(FX_DEPTHS.ORBS);
    crossView.setTint(HEALTH_PICKUP_VISUAL.COLOR);
    crossView.setDepth(FX_DEPTHS.ORBS);

    const pickup: HealthPickup = {
      glowView,
      crossView,
      poolIndex,
      x: 0,
      y: 0,
      ageMs: 0
    };

    this.setVisible(pickup, false);

    return pickup;
  }

  private syncView(pickup: HealthPickup): void {
    const pulse =
      1 +
      Math.sin(pickup.ageMs * HEALTH_PICKUP_VISUAL.PULSE_SPEED_RADIANS_PER_MS) *
        HEALTH_PICKUP_VISUAL.PULSE_SCALE_AMOUNT;
    const displaySize = HEALTH_PICKUP_VISUAL.DISPLAY_SIZE * pulse;
    const remainingMs = HEALTH_PICKUP_LIFETIME_MS - pickup.ageMs;
    const isBlinkedOff =
      remainingMs <= HEALTH_PICKUP_EXPIRY_WARNING_MS &&
      Math.floor(remainingMs / HEALTH_PICKUP_VISUAL.EXPIRY_BLINK_INTERVAL_MS) % 2 === 0;
    const alpha = isBlinkedOff ? HEALTH_PICKUP_VISUAL.EXPIRY_BLINK_ALPHA : 1;

    pickup.glowView.setPosition(pickup.x, pickup.y);
    pickup.glowView.setAlpha(HEALTH_PICKUP_VISUAL.GLOW_ALPHA * alpha);
    pickup.crossView.setPosition(pickup.x, pickup.y);
    pickup.crossView.setDisplaySize(displaySize, displaySize);
    pickup.crossView.setAlpha(alpha);
  }

  private setVisible(pickup: HealthPickup, isVisible: boolean): void {
    pickup.glowView.setActive(isVisible).setVisible(isVisible);
    pickup.crossView.setActive(isVisible).setVisible(isVisible);
  }

  /** Swap-remove: the last active pickup fills the freed slot, no array shifting. */
  private deactivate(activePickupIndex: number): void {
    const pickup = this.activePickups[activePickupIndex];
    const lastActivePickup = this.activePickups.pop();

    if (lastActivePickup && lastActivePickup !== pickup) {
      this.activePickups[activePickupIndex] = lastActivePickup;
    }

    this.setVisible(pickup, false);
    this.freePickupIndexes.push(pickup.poolIndex);
  }
}
