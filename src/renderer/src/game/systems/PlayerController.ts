import { run } from "@/sandbox/runtime";
import Phaser from "phaser";
import {
  PLAYER_DAMAGE_INVULNERABILITY_MS,
  PLAYER_DASH,
  PLAYER_DISPLAY_SIZE,
  PLAYER_MAX_HEALTH,
  PLAYER_MOVE_SPEED,
  PLAYER_RADIUS,
  PLAYER_START_X_RATIO,
  PLAYER_START_Y_RATIO,
  PLAYER_TEXTURE_KEY,
} from "../config/player-config";
import { FX_DEPTHS, PLAYER_FX } from "../config/fx-config";
import { MILLISECONDS_PER_SECOND } from "../config/time-config";
import { type CombatFeedback } from "../fx/combat-feedback";
import {
  emitGameplayEvent,
  GAMEPLAY_EVENTS,
} from "../events/gameplay-events";
import { ArenaBounds } from "./ArenaBounds";
import { type GameplayController } from "./GameplayController";
import { getPointerArenaPosition } from "./arena-view";
import { type SkillRuntimeModifiers } from "../config/skill-config";

type MovementKeys = {
  up: Phaser.Input.Keyboard.Key;
  down: Phaser.Input.Keyboard.Key;
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
};

export type PlayerGameObject = Phaser.GameObjects.Image;

export class PlayerController implements GameplayController {
  private readonly playerDashDurationMs =
    (import.meta.env.DEV ? run?.player?.dashDurationMs : undefined) ?? PLAYER_DASH.DURATION_MS;
  private readonly playerDashDistance =
    (import.meta.env.DEV ? run?.player?.dashDistance : undefined) ?? PLAYER_DASH.DISTANCE;
  private readonly playerDashCooldownMs =
    (import.meta.env.DEV ? run?.player?.dashCooldownMs : undefined) ?? PLAYER_DASH.COOLDOWN_MS;
  private readonly playerDashInvulnerabilityMs =
    (import.meta.env.DEV ? run?.player?.dashInvulnerabilityMs : undefined) ?? PLAYER_DASH.INVULNERABILITY_MS;
  private readonly playerDamageInvulnerabilityMs =
    (import.meta.env.DEV ? run?.player?.hitInvulnerabilityMs : undefined) ?? PLAYER_DAMAGE_INVULNERABILITY_MS;
  private readonly playerMoveSpeed =
    (import.meta.env.DEV ? run?.player?.speed : undefined) ?? PLAYER_MOVE_SPEED;
  private readonly playerMaxHealth =
    (import.meta.env.DEV ? run?.player?.maxHp : undefined) ?? PLAYER_MAX_HEALTH;

  private readonly movement = new Phaser.Math.Vector2();
  private readonly player: PlayerGameObject;
  private readonly cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private readonly movementKeys?: MovementKeys;
  private currentHealth = this.playerMaxHealth;
  private currentMaxHealth = this.playerMaxHealth;
  private invulnerabilityTimerMs = 0;
  private readonly dashDirection = new Phaser.Math.Vector2();
  private dashRemainingMs = 0;
  private dashCooldownRemainingMs = 0;
  private dashInvulnerabilityRemainingMs = 0;
  private dashUseCount = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly arenaBounds: ArenaBounds,
    private readonly getSkillModifiers: () => SkillRuntimeModifiers,
    private readonly feedback: CombatFeedback,
    initialHealth = this.playerMaxHealth,
    initialMaxHealthBonus = 0,
  ) {
    this.currentMaxHealth =
      this.playerMaxHealth + initialMaxHealthBonus;
    this.currentHealth = Phaser.Math.Clamp(
      initialHealth,
      0,
      this.currentMaxHealth,
    );
    this.player = scene.add.image(
      arenaBounds.width * PLAYER_START_X_RATIO,
      arenaBounds.height * PLAYER_START_Y_RATIO,
      PLAYER_TEXTURE_KEY,
    );
    this.player.setDisplaySize(PLAYER_DISPLAY_SIZE, PLAYER_DISPLAY_SIZE);
    this.player.setDepth(FX_DEPTHS.PLAYER);

    // Phaser concept: `createCursorKeys` returns the arrow keys plus Space and
    // Shift, so the dash needs no extra key registration.
    this.cursors = scene.input.keyboard?.createCursorKeys();

    const keys = scene.input.keyboard?.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    });

    if (keys && !Array.isArray(keys)) {
      this.movementKeys = keys as MovementKeys;
    }

    this.publishHealth();
  }

  get gameObject(): PlayerGameObject {
    return this.player;
  }

  /**
   * Visual-only swell (level-up intro, stage-clear flare). `progress` runs 0
   * to 1; the ship grows by `peakScale` half-way and is back at normal size at
   * the end.
   */
  setSurge(progress: number, peakScale: number): void {
    const swell = progress >= 1 ? 0 : Math.sin(Math.PI * progress) * peakScale;
    const displaySize = PLAYER_DISPLAY_SIZE * (1 + swell);

    this.player.setDisplaySize(displaySize, displaySize);
  }

  get health(): number {
    return this.currentHealth;
  }

  get maxHealth(): number {
    return this.currentMaxHealth;
  }

  get canTakeDamage(): boolean {
    if (import.meta.env.DEV && run?.player?.invincible) return false;
    return (
      this.currentHealth > 0 &&
      this.invulnerabilityTimerMs <= 0 &&
      this.dashInvulnerabilityRemainingMs <= 0
    );
  }

  get isDashing(): boolean {
    return this.dashRemainingMs > 0;
  }

  update(delta: number): void {
    this.updateInvulnerability(delta);
    this.updateDashTimers(delta);
    this.updateMovementVector();

    if (this.dashRemainingMs <= 0 && this.isDashRequested()) {
      this.startDash();
    }

    if (this.dashRemainingMs > 0) {
      this.updateDash(delta);
      return;
    }

    if (this.movement.lengthSq() === 0) {
      return;
    }

    this.movement.normalize();

    const deltaSeconds = delta / MILLISECONDS_PER_SECOND;
    const moveSpeed =
      this.playerMoveSpeed * this.getSkillModifiers().moveSpeedMultiplier;
    const nextX = this.player.x + this.movement.x * moveSpeed * deltaSeconds;
    const nextY = this.player.y + this.movement.y * moveSpeed * deltaSeconds;
    const clampedPosition = this.arenaBounds.clampCircle(
      nextX,
      nextY,
      PLAYER_RADIUS,
    );

    this.player.setPosition(clampedPosition.x, clampedPosition.y);
  }

  /**
   * Moves the player by an outside force, such as a boss's pull. A dash
   * ignores it, so dashing is always a way out.
   */
  push(offsetX: number, offsetY: number): void {
    if (this.dashRemainingMs > 0 || this.currentHealth <= 0) {
      return;
    }

    const clampedPosition = this.arenaBounds.clampCircle(
      this.player.x + offsetX,
      this.player.y + offsetY,
      PLAYER_RADIUS
    );

    this.player.setPosition(clampedPosition.x, clampedPosition.y);
  }

  /** Brings the ship back inside after the arena changed shape. */
  keepInArena(): void {
    const { x, y } = this.arenaBounds.clampCircle(
      this.player.x,
      this.player.y,
      PLAYER_RADIUS
    );

    this.player.setPosition(x, y);
  }

  takeDamage(damageAmount: number): void {
    if (!this.canTakeDamage) {
      return;
    }

    this.currentHealth = Phaser.Math.Clamp(
      this.currentHealth - damageAmount,
      0,
      this.currentMaxHealth,
    );
    this.invulnerabilityTimerMs = this.playerDamageInvulnerabilityMs;

    // A lethal hit skips the usual hit ring: the scene plays the ship's
    // destruction instead, and the two effects would overlap.
    if (this.currentHealth > 0) {
      this.feedback.playerDamaged(this.player.x, this.player.y);
    }

    this.publishHealth();
  }

  destroy(): void {
    this.player.destroy();
  }

  /** Restores health, never past the maximum. */
  heal(healAmount: number): void {
    if (healAmount <= 0 || this.currentHealth <= 0) {
      return;
    }

    this.currentHealth = Math.min(
      this.currentMaxHealth,
      this.currentHealth + healAmount
    );
    this.publishHealth();
  }

  increaseMaxHealth(maxHealthBonus: number): void {
    if (maxHealthBonus <= 0) {
      return;
    }

    this.currentMaxHealth += maxHealthBonus;
    this.currentHealth = Phaser.Math.Clamp(
      this.currentHealth + maxHealthBonus,
      0,
      this.currentMaxHealth,
    );
    this.publishHealth();
  }

  private updateInvulnerability(delta: number): void {
    if (this.invulnerabilityTimerMs <= 0) {
      return;
    }

    this.invulnerabilityTimerMs = Math.max(0, this.invulnerabilityTimerMs - delta);

    // Blink while invulnerable so the player can see the grace window.
    const blinkPhase = Math.floor(
      this.invulnerabilityTimerMs / PLAYER_FX.INVULNERABLE_BLINK_INTERVAL_MS
    );
    const isDimmed = this.invulnerabilityTimerMs > 0 && blinkPhase % 2 === 0;

    this.player.setAlpha(isDimmed ? PLAYER_FX.INVULNERABLE_MIN_ALPHA : 1);
  }

  private isDashRequested(): boolean {
    const cursors = this.cursors;

    if (!cursors || this.dashCooldownRemainingMs > 0) {
      return false;
    }

    // Phaser concept: `JustDown` is true only on the frame a key goes down, so
    // holding the key does not dash again when the cooldown ends. Both keys
    // are read every time so neither keeps a stale "just pressed" flag.
    const isSpaceJustDown = Phaser.Input.Keyboard.JustDown(cursors.space);
    const isShiftJustDown = Phaser.Input.Keyboard.JustDown(cursors.shift);

    return isSpaceJustDown || isShiftJustDown;
  }

  private startDash(): void {
    // Dash where the player is steering; with no input, dash toward the aim.
    if (this.movement.lengthSq() > 0) {
      this.dashDirection.copy(this.movement).normalize();
    } else {
      getPointerArenaPosition(this.scene, this.dashDirection).subtract(this.player);

      if (this.dashDirection.lengthSq() === 0) {
        this.dashDirection.set(0, -1);
      } else {
        this.dashDirection.normalize();
      }
    }

    this.dashRemainingMs = this.playerDashDurationMs;
    this.dashCooldownRemainingMs = this.playerDashCooldownMs;
    this.dashInvulnerabilityRemainingMs = this.playerDashInvulnerabilityMs;
    this.dashUseCount += 1;
    this.feedback.playerDashed(this.player.x, this.player.y);
    emitGameplayEvent(GAMEPLAY_EVENTS.PLAYER_DASHED, {
      useCount: this.dashUseCount,
      cooldownMs: this.playerDashCooldownMs
    });
  }

  private updateDash(delta: number): void {
    // Never travel further than the time the dash has left.
    const stepMs = Math.min(delta, this.dashRemainingMs);
    const stepDistance =
      (this.playerDashDistance / this.playerDashDurationMs) * stepMs;
    const clampedPosition = this.arenaBounds.clampCircle(
      this.player.x + this.dashDirection.x * stepDistance,
      this.player.y + this.dashDirection.y * stepDistance,
      PLAYER_RADIUS
    );

    this.player.setPosition(clampedPosition.x, clampedPosition.y);
    this.dashRemainingMs -= stepMs;
  }

  private updateDashTimers(delta: number): void {
    this.dashCooldownRemainingMs = Math.max(
      0,
      this.dashCooldownRemainingMs - delta
    );
    this.dashInvulnerabilityRemainingMs = Math.max(
      0,
      this.dashInvulnerabilityRemainingMs - delta
    );
  }

  private publishHealth(): void {
    emitGameplayEvent(GAMEPLAY_EVENTS.PLAYER_HEALTH_CHANGED, {
      current: this.currentHealth,
      max: this.currentMaxHealth,
    });
  }

  private updateMovementVector(): void {
    this.movement.set(0, 0);

    if (this.isMovingLeft()) {
      this.movement.x -= 1;
    }

    if (this.isMovingRight()) {
      this.movement.x += 1;
    }

    if (this.isMovingUp()) {
      this.movement.y -= 1;
    }

    if (this.isMovingDown()) {
      this.movement.y += 1;
    }
  }

  private isMovingLeft(): boolean {
    return Boolean(this.cursors?.left.isDown || this.movementKeys?.left.isDown);
  }

  private isMovingRight(): boolean {
    return Boolean(this.cursors?.right.isDown || this.movementKeys?.right.isDown);
  }

  private isMovingUp(): boolean {
    return Boolean(this.cursors?.up.isDown || this.movementKeys?.up.isDown);
  }

  private isMovingDown(): boolean {
    return Boolean(this.cursors?.down.isDown || this.movementKeys?.down.isDown);
  }
}
