import { run } from "@/sandbox/runtime";
import Phaser from "phaser";
import {
  BULLET_DEFAULT_DIRECTION_X,
  BULLET_DEFAULT_DIRECTION_Y,
  BULLET_FIRE_COOLDOWN_MS,
  BULLET_SPREAD_STEP_RADIANS
} from "../config/bullet-config";
import { PLAYER_BULLET_MUZZLE_OFFSET } from "../config/player-config";
import {
  MIN_FIRE_COOLDOWN_MULTIPLIER,
  type SkillRuntimeModifiers,
} from "../config/skill-config";
import { type CombatFeedback } from "../fx/combat-feedback";
import { ArenaBounds } from "./ArenaBounds";
import { BulletPool } from "./BulletPool";
import { type GameplayController } from "./GameplayController";
import { type PlayerGameObject } from "./PlayerController";

export class WeaponController implements GameplayController {
  private readonly bulletFireCooldownMs =
    (import.meta.env.DEV ? run?.player?.bulletCooldownMs : undefined) ?? BULLET_FIRE_COOLDOWN_MS;

  private readonly bulletPool: BulletPool;
  private readonly fireDirection = new Phaser.Math.Vector2();
  private fireCooldownRemainingMs = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    arenaBounds: ArenaBounds,
    private readonly getPlayer: () => PlayerGameObject,
    private readonly updateAimDirection: () => void,
    private readonly getAimDirection: () => Phaser.Math.Vector2,
    private readonly getSkillModifiers: () => SkillRuntimeModifiers,
    private readonly feedback: CombatFeedback
  ) {
    this.bulletPool = new BulletPool(scene, arenaBounds, getSkillModifiers);
  }

  update(delta: number): void {
    if (import.meta.env.DEV && this.bulletFireCooldownMs === 0) {
      this.fireAtCursor();
      this.bulletPool.update(delta);
      return;
    }
    this.fireCooldownRemainingMs -= delta;

    while (this.fireCooldownRemainingMs <= 0) {
      const fireCooldownMs = this.getFireCooldownMs();

      if (fireCooldownMs <= 0) {
        return;
      }

      this.fireAtCursor();
      this.fireCooldownRemainingMs += fireCooldownMs;
    }

    this.bulletPool.update(delta);
  }

  get bullets(): BulletPool {
    return this.bulletPool;
  }

  destroy(): void {
    this.bulletPool.destroy();
  }

  private fireAtCursor(): void {
    const player = this.getPlayer();
    this.updateAimDirection();

    const aimDirection = this.getAimDirection();
    this.fireDirection.set(aimDirection.x, aimDirection.y);

    if (this.fireDirection.lengthSq() === 0) {
      this.fireDirection.set(
        BULLET_DEFAULT_DIRECTION_X,
        BULLET_DEFAULT_DIRECTION_Y,
      );
    }

    this.fireDirection.normalize();

    const muzzleX = player.x + this.fireDirection.x * PLAYER_BULLET_MUZZLE_OFFSET;
    const muzzleY = player.y + this.fireDirection.y * PLAYER_BULLET_MUZZLE_OFFSET;

    // Spread Shot: the bullets fan out evenly around the aim direction. With
    // one bullet the offset is zero, so this is also the plain single shot.
    const projectileCount = 1 + this.getSkillModifiers().projectileCountBonus;
    const aimAngle = Math.atan2(this.fireDirection.y, this.fireDirection.x);
    const firstAngle =
      aimAngle - ((projectileCount - 1) * BULLET_SPREAD_STEP_RADIANS) / 2;

    for (
      let projectileIndex = 0;
      projectileIndex < projectileCount;
      projectileIndex += 1
    ) {
      const angle = firstAngle + projectileIndex * BULLET_SPREAD_STEP_RADIANS;

      this.bulletPool.spawn({
        x: muzzleX,
        y: muzzleY,
        directionX: Math.cos(angle),
        directionY: Math.sin(angle)
      });
    }

    this.feedback.weaponFired(
      muzzleX,
      muzzleY,
      this.fireDirection.x,
      this.fireDirection.y
    );
  }

  private getFireCooldownMs(): number {
    return (
      this.bulletFireCooldownMs *
      Math.max(
        MIN_FIRE_COOLDOWN_MULTIPLIER,
        this.getSkillModifiers().fireCooldownMultiplier,
      )
    );
  }
}
