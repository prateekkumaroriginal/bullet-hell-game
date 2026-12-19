import { run } from "@/sandbox/runtime";
import Phaser from "phaser";
import {
  BULLET_BURST_INTERVAL_MS,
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
  /**
   * Time until the next bullet of any kind: the next Repeater bullet while a
   * round is firing, otherwise the next round.
   */
  private fireCooldownRemainingMs = 0;
  /** Aim of the shot that started the current round. */
  private readonly burstDirection = new Phaser.Math.Vector2();
  /** Repeater bullets still to fire in the current round. */
  private burstShotsRemaining = 0;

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

  /**
   * One timer drives both the rounds and the Repeater bullets inside them, and
   * the fire cooldown only starts after a round's last bullet. So the gap
   * between rounds is the same with or without Repeater, and a round can never
   * be cut short by the next one, however low Rapid Fire takes the cooldown.
   */
  update(delta: number): void {
    // Sandbox "zero cooldown": one bullet every update, Repeater bullets included.
    if (import.meta.env.DEV && this.bulletFireCooldownMs === 0) {
      if (this.burstShotsRemaining > 0) {
        this.fireBurstBullet();
      } else {
        this.fireAtCursor();
      }

      this.bulletPool.update(delta);
      return;
    }
    this.fireCooldownRemainingMs -= delta;

    while (this.fireCooldownRemainingMs <= 0) {
      const fireCooldownMs = this.getFireCooldownMs();

      if (fireCooldownMs <= 0) {
        return;
      }

      if (this.burstShotsRemaining > 0) {
        this.fireBurstBullet();
      } else {
        this.fireAtCursor();
      }

      this.fireCooldownRemainingMs +=
        this.burstShotsRemaining > 0 ? BULLET_BURST_INTERVAL_MS : fireCooldownMs;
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

    // Repeater: the rest of this round follows down the same line.
    this.burstDirection.copy(this.fireDirection);
    this.burstShotsRemaining = this.getSkillModifiers().burstCountBonus;
  }

  /**
   * Fires one Repeater bullet. It keeps the direction of the shot that started
   * the round, so the bullets travel in a line behind one another instead of
   * fanning or sitting side by side.
   */
  private fireBurstBullet(): void {
    const player = this.getPlayer();
    const muzzleX = player.x + this.burstDirection.x * PLAYER_BULLET_MUZZLE_OFFSET;
    const muzzleY = player.y + this.burstDirection.y * PLAYER_BULLET_MUZZLE_OFFSET;

    this.bulletPool.spawn({
      x: muzzleX,
      y: muzzleY,
      directionX: this.burstDirection.x,
      directionY: this.burstDirection.y
    });
    this.feedback.weaponFired(
      muzzleX,
      muzzleY,
      this.burstDirection.x,
      this.burstDirection.y
    );
    this.burstShotsRemaining -= 1;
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
