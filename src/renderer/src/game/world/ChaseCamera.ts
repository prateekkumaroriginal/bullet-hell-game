import { PerspectiveCamera, Vector3 } from "three";
import { CHASE as C } from "../config/chase-config";
import { FLIGHT } from "../config/flight-config";
import { ENEMY_FX_PALETTES } from "../config/fx-config";
import { MILLISECONDS_PER_SECOND } from "../config/time-config";
import type { Enemy } from "../systems/EnemyPool";
import type { EnemyBullet } from "../systems/EnemyBulletPool";
import type { PlayerController, PlayerGameObject } from "../systems/PlayerController";
import type { Position3 } from "../systems/flight";

export class ChaseCamera {
  readonly lens = new PerspectiveCamera(C.fov, 1, C.near, C.far);
  readonly aim = { x: 0, y: -1 };
  heading = 0;
  private target?: Enemy;
  private targetId = 0;
  private readonly projected = new Vector3();
  private readonly forward = new Vector3();
  private readonly look = new Vector3();

  constructor() {
    this.lens.up.set(0, 0, 1);
  }

  reset(): void {
    this.heading = 0;
    this.target = undefined;
    this.targetId = 0;
  }

  resize(width: number, height: number): void {
    this.lens.aspect = width / height;
    this.lens.updateProjectionMatrix();
  }

  follow(player: PlayerController): void {
    const p = player.gameObject;
    const distance = C.distance + Math.sin(player.dashProgress * Math.PI) * C.dashPullback;
    this.forward.set(Math.sin(this.heading), Math.cos(this.heading), 0);
    this.lens.position.set(p.x, -p.y, p.z + C.height).addScaledVector(this.forward, -distance);
    this.look.copy(this.lens.position).add(this.forward);
    this.look.z -= C.depression;
    this.lens.lookAt(this.look);
    this.lens.updateMatrixWorld();
  }

  private project(point: Position3, width: number, height: number): Vector3 {
    const screen = this.projected.set(point.x, -point.y, point.z).project(this.lens);
    screen.x = (1 + screen.x) * width / 2;
    screen.y = (1 - screen.y) * height / 2;
    return screen;
  }

  steer(scene: Phaser.Scene, player: PlayerController, enemies: readonly Enemy[], delta: number): void {
    this.follow(player);
    const p = player.gameObject;
    const { width, height } = scene.scale;
    const pointer = scene.input.activePointer;
    const mouse = scene.input.manager.isOver && (pointer.x > 0 || pointer.y > 0);
    const horizontal = mouse ? pointer.x * 2 / width - 1 : 0;
    const turning = Math.abs(horizontal) > C.turnEdge;
    let hovered: Enemy | undefined;
    let closest: Enemy | undefined;
    let nearest = Infinity;
    let best = C.lockPixels ** 2;
    for (const enemy of enemies) {
      const d = (p.x - enemy.x) ** 2 + (p.y - enemy.y) ** 2;
      if (d < nearest) {
        nearest = d;
        closest = enemy;
      }
      const s = this.project(enemy, width, height);
      if (!mouse || s.z < -1 || s.z > 1) continue;
      const error = (s.x - pointer.x) ** 2 + (s.y - pointer.y) ** 2;
      if (error < best) {
        best = error;
        hovered = enemy;
      }
    }
    const current = this.target?.isActive && this.target.spawnId === this.targetId ? this.target : undefined;
    this.target = turning ? undefined : hovered ?? current ?? closest;
    this.targetId = this.target?.spawnId ?? 0;
    const dt = Math.min(C.maxDelta, delta) / MILLISECONDS_PER_SECOND;
    if (this.target) {
      const angle = Math.atan2(this.target.x - p.x, p.y - this.target.y);
      const diff = angle - this.heading;
      const turn = Math.atan2(Math.sin(diff), Math.cos(diff)) * C.trackingRate;
      this.heading += Math.max(-C.maxTurn, Math.min(C.maxTurn, turn)) * dt;
    } else if (turning) {
      this.heading += horizontal * C.freeTurn * dt;
    }
    // Keep the ship facing forward while the camera turns to a new lock.
    const desired = this.target ? Math.atan2(this.target.x - p.x, p.y - this.target.y) : this.heading;
    const offset = desired - this.heading;
    const angle = this.heading + Math.max(-C.maxAimOffset,
      Math.min(C.maxAimOffset, Math.atan2(Math.sin(offset), Math.cos(offset))));
    this.aim.x = Math.sin(angle);
    this.aim.y = -Math.cos(angle);
  }

  draw(hud: Phaser.GameObjects.Graphics, player: PlayerGameObject, enemies: readonly Enemy[],
    bullets: readonly EnemyBullet[], width: number, height: number): void {
    const axis = C.altitudeInset;
    const mid = height / 2;
    const marker = mid - player.z / FLIGHT.ceiling * C.altitudeHeight;
    hud.lineStyle(1, C.radarLine, C.radarAlpha);
    hud.lineBetween(axis, mid - C.altitudeHeight, axis, mid + C.altitudeHeight);
    for (let i = -C.altitudeSteps; i <= C.altitudeSteps; i++) {
      const y = mid + i * C.altitudeHeight / C.altitudeSteps;
      hud.lineBetween(axis, y, axis + C.altitudeWidth, y);
    }
    hud.fillStyle(C.lockColor).fillTriangle(axis, marker, axis - C.altitudeWidth,
      marker - C.altitudeWidth, axis - C.altitudeWidth, marker + C.altitudeWidth);
    const cx = width - C.radarInset;
    const cy = height - C.radarInset;
    const radius = C.radarSize;
    hud.fillStyle(C.radarBack, C.radarAlpha).fillCircle(cx, cy, radius);
    hud.lineStyle(1, C.radarLine, C.radarAlpha).strokeCircle(cx, cy, radius);
    hud.strokeCircle(cx, cy, radius / 2);
    hud.lineBetween(cx - radius, cy, cx + radius, cy);
    hud.lineBetween(cx, cy - radius, cx, cy + radius);
    const nose = C.radarShip;
    hud.fillStyle(C.lockColor).fillTriangle(cx, cy - nose, cx + nose, cy + nose, cx - nose, cy + nose);
    const sin = Math.sin(this.heading);
    const cos = Math.cos(this.heading);
    const dot = (point: Position3, color: number, size: number) => {
      const x = point.x - player.x;
      const y = point.y - player.y;
      const scale = radius / Math.max(C.radarRange, Math.hypot(x, y));
      hud.fillStyle(color).fillCircle(cx + (x * cos + y * sin) * scale, cy + (y * cos - x * sin) * scale, size);
    };
    for (const e of enemies) dot(e, ENEMY_FX_PALETTES[e.typeId].primary, C.radarDot);
    for (const b of bullets) {
      if (Math.abs(b.z - player.z) < FLIGHT.warningDistance &&
        (b.x - player.x) ** 2 + (b.y - player.y) ** 2 < C.nearThreat ** 2) {
        dot(b, C.radarThreat, C.dangerSize);
      }
    }
    if (!this.target?.isActive || this.target.spawnId !== this.targetId) return;
    const s = this.project(this.target, width, height);
    if (s.z < -1 || s.z > 1) return;
    hud.lineStyle(C.stroke, C.lockColor);
    const r = C.lockSize + this.target.radius * height /
      this.lens.position.distanceTo(this.look.set(this.target.x, -this.target.y, this.target.z));
    for (const dx of [-1, 1]) {
      for (const dy of [-1, 1]) {
        const x = s.x + r * dx;
        const y = s.y + r * dy;
        hud.lineBetween(x, y, x - dx * C.lockArm, y);
        hud.lineBetween(x, y, x, y - dy * C.lockArm);
      }
    }
  }
}
