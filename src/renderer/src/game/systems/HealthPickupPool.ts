import { run } from "@/sandbox/runtime";
import Phaser from "phaser";
import { COLLISION_CATEGORIES, canCollide } from "../config/collision-config";
import { FX_DEPTHS } from "../config/fx-config";
import {
  COMET_LIFETIME_FRACTION,
  HEALTH_PICKUP_ATTRACT_RADIUS,
  HEALTH_PICKUP_ATTRACT_SPEED,
  HEALTH_PICKUP_COLLECT_RADIUS,
  HEALTH_PICKUP_EXPIRY_WARNING_MS,
  HEALTH_PICKUP_HEAL_AMOUNT,
  HEALTH_PICKUP_LIFETIME_MS,
  HEALTH_PICKUP_POOL_SIZE,
  HEALTH_PICKUP_VISUAL
} from "../config/health-pickup-config";
import { PICKUP_ART, pickupFrame } from "../config/pickup-art";
import { MILLISECONDS_PER_SECOND } from "../config/time-config";
import { type CombatFeedback } from "../fx/combat-feedback";
import { type GameplayController } from "./GameplayController";
import { type PlayerController } from "./PlayerController";

type HealthPickup = {
  crossView: Phaser.GameObjects.Image;
  cometView: Phaser.GameObjects.Image;
  poolIndex: number;
  x: number;
  y: number;
  ageMs: number;
};

/**
 * Repair pickups dropped by destroyed enemies.
 *
 * Phaser concept: this is the same object pool pattern as the bullets and the
 * experience drops. Every pickup is created once, hidden, and reused, so a kill
 * never allocates or destroys game objects mid-fight.
 */
export class HealthPickupPool implements GameplayController {
  private readonly healthPickupAttractRadius =
    (import.meta.env.DEV ? run?.pickupSettings?.repairAttractRadius : undefined) ?? HEALTH_PICKUP_ATTRACT_RADIUS;
  private readonly healthPickupAttractSpeed =
    (import.meta.env.DEV ? run?.pickupSettings?.repairAttractSpeed : undefined) ?? HEALTH_PICKUP_ATTRACT_SPEED;
  private readonly healthPickupCollectRadius =
    (import.meta.env.DEV ? run?.pickupSettings?.repairCollectRadius : undefined) ?? HEALTH_PICKUP_COLLECT_RADIUS;
  private readonly healthPickupHealAmount =
    (import.meta.env.DEV ? run?.pickupSettings?.heal : undefined) ?? HEALTH_PICKUP_HEAL_AMOUNT;
  private readonly healthPickupLifetimeMs =
    (import.meta.env.DEV ? run?.pickupSettings?.lifetimeMs : undefined) ?? HEALTH_PICKUP_LIFETIME_MS;

  private readonly pickups: HealthPickup[];
  private readonly activePickups: HealthPickup[] = [];
  private readonly freePickupIndexes: number[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly feedback: CombatFeedback
  ) {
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
  spawn(x: number, y: number): boolean {
    const pickupIndex = this.freePickupIndexes.pop();

    if (pickupIndex === undefined) {
      return false;
    }

    const pickup = this.pickups[pickupIndex];

    pickup.x = x;
    pickup.y = y;
    pickup.ageMs = 0;
    this.syncView(pickup);
    this.setVisible(pickup, true);
    this.activePickups.push(pickup);
    return true;
  }

  update(delta: number): void {
    for (
      let pickupIndex = this.activePickups.length - 1;
      pickupIndex >= 0;
      pickupIndex -= 1
    ) {
      const pickup = this.activePickups[pickupIndex];

      pickup.ageMs += delta;

      if (pickup.ageMs >= this.healthPickupLifetimeMs) {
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
      this.healthPickupCollectRadius * this.healthPickupCollectRadius;
    const attractDistanceSquared =
      this.healthPickupAttractRadius * this.healthPickupAttractRadius;
    const attractStep =
      this.healthPickupAttractSpeed * (delta / MILLISECONDS_PER_SECOND);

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
        playerController.heal(this.healthPickupHealAmount);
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
      pickup.crossView.destroy();
      pickup.cometView.destroy();
    }

    this.activePickups.length = 0;
    this.freePickupIndexes.length = 0;
  }

  private createPickup(poolIndex: number): HealthPickup {
    const art = PICKUP_ART.NEON;
    const createView = () =>
      this.scene.add
        .image(0, 0, art.key, 0)
        .setDisplaySize(art.displaySize, art.displaySize)
        .setDepth(FX_DEPTHS.ORBS);

    const pickup: HealthPickup = {
      crossView: createView(),
      cometView: createView(),
      poolIndex,
      x: 0,
      y: 0,
      ageMs: 0
    };

    this.setVisible(pickup, false);

    return pickup;
  }

  private syncView(pickup: HealthPickup): void {
    const { ageMs, crossView, cometView, x, y } = pickup;
    const art = PICKUP_ART.NEON;
    const visual = HEALTH_PICKUP_VISUAL;
    const warningMs = Math.max(0, ageMs - (this.healthPickupLifetimeMs - HEALTH_PICKUP_EXPIRY_WARNING_MS));

    // Speed up only the warning portion so the comet never jumps along its orbit.
    const orbitMs = ageMs + warningMs * (visual.FINAL_ORBIT_SPEED - 1);
    const frame = pickupFrame(art, orbitMs);
    const pulse = Math.cos(Math.PI * warningMs / visual.PULSE_PERIOD_MS) ** 2;
    crossView.setPosition(x, y).setFrame(frame)
      .setAlpha(Phaser.Math.Linear(visual.PULSE_MIN_ALPHA, 1, pulse));

    const fade = Phaser.Math.Clamp((this.healthPickupLifetimeMs * COMET_LIFETIME_FRACTION - ageMs) / visual.COMET_FADE_MS, 0, 1);
    if (fade > 0) {
      cometView.setPosition(x, y).setFrame(frame + art.frameCount).setAlpha(fade);
    } else if (cometView.visible) {
      cometView.setActive(false).setVisible(false);
    }
  }

  private setVisible(pickup: HealthPickup, isVisible: boolean): void {
    pickup.crossView.setActive(isVisible).setVisible(isVisible);
    pickup.cometView.setActive(isVisible).setVisible(isVisible);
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
