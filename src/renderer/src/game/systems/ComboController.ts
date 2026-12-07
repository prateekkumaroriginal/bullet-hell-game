import { COMBO_TIMEOUT_MS } from "../config/combo-config";
import { emitGameplayEvent, GAMEPLAY_EVENTS } from "../events/gameplay-events";
import { type GameplayController } from "./GameplayController";

/**
 * Tracks the current kill streak. Kills extend the streak window; taking
 * damage or waiting too long breaks it.
 *
 * It publishes only when the count changes, never per frame, so React
 * re-renders stay proportional to kills rather than to frame rate.
 */
export class ComboController implements GameplayController {
  private count = 0;
  private best = 0;
  private remainingMs = 0;

  constructor() {
    this.publish();
  }

  registerKill(): void {
    this.count += 1;
    this.best = Math.max(this.best, this.count);
    this.remainingMs = COMBO_TIMEOUT_MS;
    this.publish();
  }

  breakCombo(): void {
    if (this.count === 0) {
      return;
    }

    this.count = 0;
    this.remainingMs = 0;
    this.publish();
  }

  update(delta: number): void {
    if (this.count === 0) {
      return;
    }

    this.remainingMs -= delta;

    if (this.remainingMs <= 0) {
      this.breakCombo();
    }
  }

  destroy(): void {
    this.count = 0;
    this.remainingMs = 0;
  }

  private publish(): void {
    emitGameplayEvent(GAMEPLAY_EVENTS.COMBO_CHANGED, {
      count: this.count,
      best: this.best,
      timeoutMs: COMBO_TIMEOUT_MS
    });
  }
}
