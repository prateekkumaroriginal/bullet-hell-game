import { run } from "@/sandbox/runtime";
import Phaser from "phaser";
import {
  EXPERIENCE_ORB_ATTRACT_RADIUS,
  EXPERIENCE_ORB_ATTRACT_SPEED,
  EXPERIENCE_ORB_COLLECT_RADIUS,
  EXPERIENCE_ORB_IDLE_DRIFT_DURATION_MS,
  EXPERIENCE_ORB_IDLE_DRIFT_SPEED,
  EXPERIENCE_ORB_POOL_SIZE
} from "../config/experience-config";
import { FX_DEPTHS } from "../config/fx-config";
import { type CombatFeedback } from "../fx/combat-feedback";
import { LEVEL_COMPLETE_OUTRO } from "../config/session-outro-config";
import { type SkillRuntimeModifiers } from "../config/skill-config";
import { PICKUP_ART, pickupFrame } from "../config/pickup-art";
import { MILLISECONDS_PER_SECOND } from "../config/time-config";
import { type GameplayController } from "./GameplayController";
import { type PlayerController } from "./PlayerController";
import { type PlayerProgressionController } from "./PlayerProgressionController";

type ExperienceOrb = {
  coreView: Phaser.GameObjects.Image;
  poolIndex: number;
  ageMs: number;
  x: number;
  y: number;
  value: number;
  driftVelocityX: number;
  driftVelocityY: number;
  driftRemainingMs: number;
  /** Where the orb was, and how long it waits, when the level-clear vacuum began. */
  vacuumStartX: number;
  vacuumStartY: number;
  vacuumDelayMs: number;
};

type SpawnExperienceOrbInput = {
  x: number;
  y: number;
  value: number;
};

export class ExperienceOrbPool implements GameplayController {
  private readonly experienceOrbAttractRadius =
    (import.meta.env.DEV ? run?.pickupSettings?.xpAttractRadius : undefined) ?? EXPERIENCE_ORB_ATTRACT_RADIUS;
  private readonly experienceOrbAttractSpeed =
    (import.meta.env.DEV ? run?.pickupSettings?.xpAttractSpeed : undefined) ?? EXPERIENCE_ORB_ATTRACT_SPEED;
  private readonly experienceOrbCollectRadius =
    (import.meta.env.DEV ? run?.pickupSettings?.xpCollectRadius : undefined) ?? EXPERIENCE_ORB_COLLECT_RADIUS;

  private readonly orbs: ExperienceOrb[];
  private readonly activeOrbs: ExperienceOrb[] = [];
  private readonly freeOrbIndexes: number[] = [];
  private readonly movementDirection = new Phaser.Math.Vector2();
  private vacuumElapsedMs = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly getSkillModifiers: () => SkillRuntimeModifiers,
    private readonly feedback: CombatFeedback
  ) {
    this.orbs = Array.from({ length: EXPERIENCE_ORB_POOL_SIZE }, (_, index) =>
      this.createOrb(index),
    );

    for (const orb of this.orbs) {
      this.freeOrbIndexes.push(orb.poolIndex);
    }
  }

  update(delta: number): void {
    const deltaSeconds = delta / MILLISECONDS_PER_SECOND;

    for (const orb of this.activeOrbs) {
      const previousFrame = pickupFrame(PICKUP_ART.PLASMA, orb.ageMs);
      orb.ageMs += delta;
      const frame = pickupFrame(PICKUP_ART.PLASMA, orb.ageMs);
      if (frame !== previousFrame) orb.coreView.setFrame(frame);

      if (orb.driftRemainingMs <= 0) {
        continue;
      }

      orb.driftRemainingMs = Math.max(0, orb.driftRemainingMs - delta);
      orb.x += orb.driftVelocityX * deltaSeconds;
      orb.y += orb.driftVelocityY * deltaSeconds;
      this.setOrbViewPosition(orb);
    }
  }

  spawn(input: SpawnExperienceOrbInput): boolean {
    const orbIndex = this.freeOrbIndexes.pop();

    if (orbIndex === undefined) {
      return false;
    }

    const orb = this.orbs[orbIndex];
    const driftAngle = Phaser.Math.Angle.Random();

    orb.x = input.x;
    orb.y = input.y;
    orb.value = input.value;
    orb.driftVelocityX = Math.cos(driftAngle) * EXPERIENCE_ORB_IDLE_DRIFT_SPEED;
    orb.driftVelocityY = Math.sin(driftAngle) * EXPERIENCE_ORB_IDLE_DRIFT_SPEED;
    orb.driftRemainingMs = EXPERIENCE_ORB_IDLE_DRIFT_DURATION_MS;
    orb.ageMs = Phaser.Math.FloatBetween(0, PICKUP_ART.PLASMA.loopMs);
    orb.coreView.setFrame(pickupFrame(PICKUP_ART.PLASMA, orb.ageMs));
    this.setOrbViewPosition(orb);
    this.setOrbViewVisible(orb, true);
    this.activeOrbs.push(orb);
    return true;
  }

  resolvePlayerCollection(
    playerController: PlayerController,
    progressionController: PlayerProgressionController,
    delta: number,
  ): void {
    const player = playerController.gameObject;
    const skillModifiers = this.getSkillModifiers();
    const collectRadius =
      this.experienceOrbCollectRadius +
      skillModifiers.experienceCollectRadiusBonus;
    const attractRadius =
      this.experienceOrbAttractRadius +
      skillModifiers.experienceAttractRadiusBonus;
    const collectDistanceSquared = collectRadius * collectRadius;
    const attractDistanceSquared = attractRadius * attractRadius;
    const deltaSeconds = delta / MILLISECONDS_PER_SECOND;

    for (let orbIndex = this.activeOrbs.length - 1; orbIndex >= 0; orbIndex -= 1) {
      const orb = this.activeOrbs[orbIndex];
      const distanceSquared = Phaser.Math.Distance.Squared(
        orb.x,
        orb.y,
        player.x,
        player.y,
      );

      if (distanceSquared <= collectDistanceSquared) {
        this.feedback.experienceCollected(orb.x, orb.y);
        progressionController.addExperience(orb.value);
        this.deactivateActiveOrb(orbIndex);
        continue;
      }

      if (distanceSquared > attractDistanceSquared) {
        continue;
      }

      this.movementDirection.set(player.x - orb.x, player.y - orb.y);

      if (this.movementDirection.lengthSq() === 0) {
        continue;
      }

      this.movementDirection.normalize();
      orb.x += this.movementDirection.x * this.experienceOrbAttractSpeed * deltaSeconds;
      orb.y += this.movementDirection.y * this.experienceOrbAttractSpeed * deltaSeconds;
      this.setOrbViewPosition(orb);
    }
  }

  /**
   * Level-clear effect: every orb left in the arena starts flying to the ship.
   * Each orb remembers where it started, so its flight is a smooth curve over
   * a fixed time rather than a chase that could miss a moving target.
   */
  beginVacuum(): void {
    const lastOrbIndex = this.activeOrbs.length - 1;

    this.vacuumElapsedMs = 0;

    for (let orbIndex = 0; orbIndex <= lastOrbIndex; orbIndex += 1) {
      const orb = this.activeOrbs[orbIndex];

      orb.vacuumStartX = orb.x;
      orb.vacuumStartY = orb.y;
      orb.vacuumDelayMs =
        lastOrbIndex > 0
          ? (orbIndex / lastOrbIndex) * LEVEL_COMPLETE_OUTRO.ORB_STAGGER_SPREAD_MS
          : 0;
      orb.driftRemainingMs = 0;
    }
  }

  /** Advance the vacuum started by `beginVacuum`. Visual only: grants no XP. */
  updateVacuum(delta: number, targetX: number, targetY: number): void {
    this.vacuumElapsedMs += delta;

    for (let orbIndex = this.activeOrbs.length - 1; orbIndex >= 0; orbIndex -= 1) {
      const orb = this.activeOrbs[orbIndex];
      const progress =
        (this.vacuumElapsedMs - orb.vacuumDelayMs) /
        LEVEL_COMPLETE_OUTRO.ORB_FLIGHT_MS;

      if (progress <= 0) {
        continue;
      }

      if (progress >= 1) {
        this.feedback.experienceCollected(targetX, targetY);
        this.deactivateActiveOrb(orbIndex);
        continue;
      }

      // Ease-in (cubic): a slow start that snaps into the ship, like suction.
      const eased = progress * progress * progress;

      orb.x = Phaser.Math.Linear(orb.vacuumStartX, targetX, eased);
      orb.y = Phaser.Math.Linear(orb.vacuumStartY, targetY, eased);
      this.setOrbViewPosition(orb);
    }
  }

  destroy(): void {
    for (const orb of this.orbs) {
      orb.coreView.destroy();
    }

    this.activeOrbs.length = 0;
    this.freeOrbIndexes.length = 0;
  }

  private createOrb(poolIndex: number): ExperienceOrb {
    const art = PICKUP_ART.PLASMA;
    const coreView = this.scene.add
      .image(0, 0, art.key, 0)
      .setDisplaySize(art.displaySize, art.displaySize)
      .setDepth(FX_DEPTHS.ORBS);

    const orb: ExperienceOrb = {
      coreView,
      poolIndex,
      ageMs: 0,
      x: 0,
      y: 0,
      value: 0,
      driftVelocityX: 0,
      driftVelocityY: 0,
      driftRemainingMs: 0,
      vacuumStartX: 0,
      vacuumStartY: 0,
      vacuumDelayMs: 0
    };

    this.setOrbViewVisible(orb, false);

    return orb;
  }

  private setOrbViewPosition(orb: ExperienceOrb): void {
    orb.coreView.setPosition(orb.x, orb.y);
  }

  private setOrbViewVisible(orb: ExperienceOrb, isVisible: boolean): void {
    orb.coreView.setActive(isVisible).setVisible(isVisible);
  }

  private deactivateActiveOrb(activeOrbIndex: number): void {
    const orb = this.activeOrbs[activeOrbIndex];
    const lastActiveOrb = this.activeOrbs.pop();

    if (lastActiveOrb && lastActiveOrb !== orb) {
      this.activeOrbs[activeOrbIndex] = lastActiveOrb;
    }

    orb.x = 0;
    orb.y = 0;
    orb.value = 0;
    orb.driftVelocityX = 0;
    orb.driftVelocityY = 0;
    orb.driftRemainingMs = 0;
    orb.ageMs = 0;
    this.setOrbViewPosition(orb);
    this.setOrbViewVisible(orb, false);
    this.freeOrbIndexes.push(orb.poolIndex);
  }
}
