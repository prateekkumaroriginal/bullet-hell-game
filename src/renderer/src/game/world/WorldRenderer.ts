import {
  Color, DirectionalLight, HemisphereLight, InstancedMesh, Mesh, MeshPhongMaterial,
  Object3D, PerspectiveCamera, Scene, WebGLRenderer
} from "three";
import { ENEMY_POOL_SIZE, ENEMY_TYPE_IDS, isBossEnemyType, type EnemyTypeId } from "../config/enemy-config";
import { FLIGHT } from "../config/flight-config";
import { GAME_BACKGROUND_COLOR } from "../config/game-window-config";
import { GAME_OVER_OUTRO } from "../config/session-outro-config";
import { STATION, VIEW } from "../config/world-config";
import type { Enemy } from "../systems/EnemyPool";
import type { PlayerController } from "../systems/PlayerController";
import { drone, fighter, station } from "./models";

export class WorldRenderer {
  private readonly world = new Scene();
  private readonly camera = new PerspectiveCamera();
  private readonly material = new MeshPhongMaterial({
    vertexColors: true,
    shininess: VIEW.shininess
  });
  private readonly ship = new Mesh(fighter(), this.material.clone());
  private readonly orbital = new Mesh(station(), this.material);
  private readonly fleets = new Map<EnemyTypeId, InstancedMesh>();
  private readonly transform = new Object3D();
  private readonly tint = new Color();
  private distance = 1;
  private offsetX = 0;
  private offsetY = 0;

  static create(canvas: HTMLCanvasElement): WorldRenderer | undefined {
    const surface = document.createElement("canvas");
    const context = surface.getContext("webgl2", { antialias: true, alpha: false });
    if (!context) {
      // The original Phaser sprites stay visible on machines without WebGL 2.
      return undefined;
    }

    const renderer = new WebGLRenderer({ canvas: surface, context });
    surface.className = "absolute inset-0 pointer-events-none";
    canvas.classList.add("relative");
    canvas.before(surface);
    return new WorldRenderer(renderer);
  }

  private constructor(private readonly renderer: WebGLRenderer) {
    this.world.background = new Color(GAME_BACKGROUND_COLOR);
    const key = new DirectionalLight(VIEW.keyColor, VIEW.keyIntensity);
    key.position.set(...VIEW.keyPosition);
    this.world.add(key, new HemisphereLight(VIEW.sky, VIEW.ground, VIEW.fillIntensity));
    this.orbital.rotation.set(STATION.tilt, STATION.yaw, 0);
    this.world.add(this.orbital, this.ship);
    for (const type of Object.values(ENEMY_TYPE_IDS)) {
      const boss = isBossEnemyType(type);
      const fleet = new InstancedMesh(drone(type, boss), this.material, boss ? 1 : ENEMY_POOL_SIZE);
      // Pool slots change owners each frame, so a cached bounding sphere is stale.
      fleet.frustumCulled = false;
      fleet.count = 0;
      this.world.add(fleet);
      this.fleets.set(type, fleet);
    }
  }

  get isAvailable(): boolean {
    return !this.renderer.getContext().isContextLost();
  }

  resize(width: number, height: number): void {
    if (!width || !height) return;
    this.renderer.setSize(width, height, false);
    this.distance = Math.max(width, height) * VIEW.distanceRatio;
    this.camera.near = VIEW.near;
    this.camera.far = this.distance * VIEW.farRatio;
    this.camera.fov = 2 * Math.atan(height / (2 * this.distance)) * 180 / Math.PI;
    this.orbital.position.set(width / 2, -height / 2, -this.distance * STATION.depth);
    this.orbital.scale.setScalar(this.distance * STATION.radius);
  }

  update(seconds: number, focusX: number, focusY: number): void {
    this.offsetX = focusX * VIEW.follow;
    this.offsetY = focusY * VIEW.follow + this.distance * VIEW.verticalOffset;
    this.orbital.rotation.z += seconds * STATION.rotationSpeed;
  }

  setDesaturation(amount: number): void {
    const brightness = 1 + (GAME_OVER_OUTRO.DESATURATED_BRIGHTNESS - 1) * amount;
    this.renderer.domElement.style.filter = amount
      ? `grayscale(${amount}) brightness(${brightness})`
      : "";
  }

  render(camera: Phaser.Cameras.Scene2D.Camera, player: PlayerController | undefined, enemies: readonly Enemy[]): void {
    const { width, height, matrixCombined } = camera;
    if (!width || !height) return;
    // Offset the lens by the same amount as the camera. Every point at z=0
    // then lands on its Phaser pixel, while deeper structures show parallax.
    const altitude = player?.gameObject.z ?? 0;
    const tracking = altitude * VIEW.trackingRatio;
    this.camera.position.set(width / 2 + this.offsetX, -height / 2 - this.offsetY, this.distance);
    this.orbital.position.z = -this.distance * STATION.depth - tracking;
    this.camera.setViewOffset(width, height,
      -this.offsetX - matrixCombined.tx, -this.offsetY - matrixCombined.ty, width, height);

    this.ship.visible = Boolean(player?.gameObject.visible);
    if (player && this.ship.visible) {
      const view = player.gameObject;
      this.ship.material.color.setScalar(view.alpha);
      const lift = Math.sin(player.dashProgress * Math.PI) * VIEW.dashHeight;
      this.place(this.ship, view.x, view.y, lift + (altitude - tracking) / this.distance, view.displayWidth / 2);
      const roll = player.isDashing ? player.dashProgress * VIEW.dashRoll : player.lateralMovement * VIEW.bank;
      this.ship.rotation.set(0, roll, -view.rotation, "ZXY");
    }

    for (const fleet of this.fleets.values()) fleet.count = 0;
    for (const enemy of enemies) {
      const fleet = this.fleets.get(enemy.typeId)!;
      const arrival = 1 - enemy.spawnRemainingMs / enemy.spawnDurationMs;
      if (arrival <= 0) continue;
      const depth = (enemy.z - tracking) / this.distance - VIEW.spawnDepth * (1 - arrival);
      this.place(this.transform, enemy.x, enemy.y, depth, enemy.radius * Math.sqrt(arrival));
      this.transform.rotation.z = -enemy.spriteView.rotation;
      this.transform.updateMatrix();
      fleet.setMatrixAt(fleet.count, this.transform.matrix);
      const distant = Math.abs(enemy.z - altitude) > enemy.radius + FLIGHT.warningDistance;
      const light = enemy.hitFlashRemainingMs > 0 ? VIEW.flash : distant ? VIEW.distantBrightness : 1;
      fleet.setColorAt(fleet.count, this.tint.setScalar(light));
      fleet.count++;
    }
    for (const fleet of this.fleets.values()) {
      if (!fleet.count) continue;
      fleet.instanceMatrix.needsUpdate = true;
      if (fleet.instanceColor) fleet.instanceColor.needsUpdate = true;
    }

    this.renderer.render(this.world, this.camera);
  }

  // Travel along the camera ray during a dash or warp-in. Only apparent size
  // changes, so the nose, aim guide and spawn marker stay aligned.
  private place(model: Object3D, x: number, y: number, depth: number, radius: number): void {
    const eye = this.camera.position;
    model.position.set(x + (eye.x - x) * depth, -y + (eye.y + y) * depth, eye.z * depth);
    model.scale.setScalar(radius);
  }

  destroy(): void {
    for (const fleet of this.fleets.values()) {
      fleet.dispose();
      fleet.geometry.dispose();
    }
    this.orbital.geometry.dispose();
    this.ship.geometry.dispose();
    this.ship.material.dispose();
    this.material.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
