import Phaser from "phaser";
import {
  BufferGeometry, Float32BufferAttribute, Color, DirectionalLight, HemisphereLight, InstancedMesh,
  LineBasicMaterial, LineSegments, Mesh, MeshPhongMaterial, Object3D, Scene,
  Vector3, WebGLRenderer
} from "three";
import { ENEMY_POOL_SIZE, ENEMY_TYPE_IDS, isBossEnemyType, type EnemyTypeId } from "../config/enemy-config";
import { FLIGHT } from "../config/flight-config";
import { CHASE as C, LIGHTS as L } from "../config/chase-config";
import { GAME_OVER_OUTRO } from "../config/session-outro-config";
import { STATION, VIEW } from "../config/world-config";
import { MILLISECONDS_PER_SECOND } from "../config/time-config";
import { ENEMY_FX_PALETTES, FX_DEPTHS, RETICLE_FX } from "../config/fx-config";
import type { EnemyController } from "../systems/EnemyController";
import type { PlayerController } from "../systems/PlayerController";
import type { WeaponController } from "../systems/WeaponController";
import type { ExperienceOrbPool } from "../systems/ExperienceOrbPool";
import type { HealthPickupPool } from "../systems/HealthPickupPool";
import type { OrbitalController } from "../systems/OrbitalController";
import { drone, fighter, station } from "./models";
import { ChaseCamera } from "./ChaseCamera";
import { FlightEffects } from "./FlightEffects";
import { makeSky } from "./sky";

type Flight = {
  player: PlayerController;
  enemies: EnemyController;
  weapons: WeaponController;
  gems: ExperienceOrbPool;
  repairs: HealthPickupPool;
  orbitals: OrbitalController;
};

export class WorldRenderer {
  private readonly world = new Scene();
  readonly chase = new ChaseCamera();
  readonly effects = new FlightEffects(this.world, this.chase.lens);
  private readonly sky = makeSky();
  private readonly material = new MeshPhongMaterial({ vertexColors: true, shininess: VIEW.shininess });
  private readonly ship = new Mesh(fighter(), this.material.clone());
  private readonly orbital = new Mesh(station(), this.material);
  private readonly grid = new LineSegments(new BufferGeometry(), new LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: C.gridOpacity,
    depthWrite: false
  }));
  private readonly fleets = new Map<EnemyTypeId, InstancedMesh>();
  private readonly transform = new Object3D();
  private readonly tint = new Color();
  private readonly hud: Phaser.GameObjects.Graphics;
  private flight?: Flight;
  private showingWorld = false;
  private time = 0;
  private seconds = 0;

  static create(scene: Phaser.Scene): WorldRenderer | undefined {
    const surface = document.createElement("canvas");
    const context = surface.getContext("webgl2", { antialias: true, alpha: false });
    if (!context) return undefined;
    const renderer = new WebGLRenderer({ canvas: surface, context });
    let world: WorldRenderer;
    try {
      world = new WorldRenderer(renderer, scene);
    } catch (error) {
      renderer.dispose();
      console.warn("3D arena unavailable, using Phaser sprites", error);
      return undefined;
    }
    surface.className = "absolute inset-0 pointer-events-none";
    scene.game.canvas.classList.add("relative");
    scene.game.canvas.before(surface);
    return world;
  }

  private constructor(private readonly renderer: WebGLRenderer, private readonly scene: Phaser.Scene) {
    this.hud = scene.add.graphics().setDepth(FX_DEPTHS.RETICLE);
    const key = new DirectionalLight(VIEW.keyColor, VIEW.keyIntensity);
    key.position.set(...VIEW.keyPosition);
    const rim = new DirectionalLight(C.skyLight, C.rimIntensity);
    rim.position.set(...C.rimPosition);
    this.world.add(key, rim, new HemisphereLight(VIEW.sky, VIEW.ground, VIEW.fillIntensity));
    this.orbital.rotation.x = C.stationAngle;
    this.world.add(this.sky.group, this.grid, this.orbital, this.ship);
    for (const type of Object.values(ENEMY_TYPE_IDS)) {
      const boss = isBossEnemyType(type);
      const fleet = new InstancedMesh(drone(type, boss), this.material, boss ? 1 : ENEMY_POOL_SIZE);
      fleet.frustumCulled = false;
      fleet.count = 0;
      this.world.add(fleet);
      this.fleets.set(type, fleet);
    }
    this.renderer.domElement.hidden = true;
    scene.events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, this.syncView);
  }

  private readonly syncView = (view: Phaser.GameObjects.GameObject): void => {
    if (view === this.hud) return;
    const id = this.scene.cameras.main.id;
    if (this.showingWorld) view.cameraFilter |= id;
    else view.cameraFilter &= ~id;
  };

  private setWorldVisible(visible: boolean): void {
    if (this.showingWorld === visible) return;
    this.showingWorld = visible;
    this.renderer.domElement.hidden = !visible;
    // Revisit existing pools only when switching renderers. Late additions,
    // such as lunge warnings, pass through the scene event above.
    for (const view of this.scene.children.list) this.syncView(view);
  }

  get isAvailable(): boolean {
    return !this.renderer.getContext().isContextLost();
  }

  setFlight(flight?: Flight): void {
    this.flight = flight;
    this.chase.reset();
    this.effects.clear();
    this.hud.clear();
    this.setWorldVisible(Boolean(flight) && this.isAvailable);
  }

  resize(width: number, height: number): void {
    if (!width || !height) return;
    this.renderer.setSize(width, height, false);
    this.chase.resize(width, height);
    this.sky.group.position.set(width / 2, -height / 2, 0);
    this.orbital.position.set(width / 2, -height / 2, C.stationDepth);
    this.orbital.scale.setScalar(C.stationRadius);
    const points: Vector3[] = [];
    const colors: Color[] = [];
    function line(a: Vector3, b: Vector3, color: number) {
      points.push(a, b);
      colors.push(new Color(color), new Color(color));
    }
    for (let x = 0; x < width; x += C.gridSpacing) {
      line(new Vector3(x, 0, C.floor), new Vector3(x, -height, C.floor), C.gridColor);
    }
    for (let y = 0; y < height; y += C.gridSpacing) {
      line(new Vector3(0, -y, C.floor), new Vector3(width, -y, C.floor), C.gridColor);
    }
    for (const x of [0, width]) {
      for (const y of [0, -height]) {
        line(new Vector3(x, y, C.floor), new Vector3(x, y, C.railHeight), C.edgeColor);
      }
      for (const z of [C.floor, C.railHeight]) {
        line(new Vector3(x, 0, z), new Vector3(x, -height, z), C.edgeColor);
      }
    }
    for (const y of [0, -height]) {
      for (const z of [C.floor, C.railHeight]) {
        line(new Vector3(0, y, z), new Vector3(width, y, z), C.edgeColor);
      }
    }
    this.grid.geometry.dispose();
    this.grid.geometry = new BufferGeometry().setFromPoints(points);
    this.grid.geometry.setAttribute("color", new Float32BufferAttribute(colors.flatMap(color => color.toArray()), 3));
  }

  update(delta: number): void {
    this.seconds = Math.min(C.maxDelta, delta) / MILLISECONDS_PER_SECOND;
    this.time += this.seconds;
    this.orbital.rotation.z += this.seconds * STATION.rotationSpeed;
    this.sky.debris.rotation.z += this.seconds * C.debrisDrift;
  }

  setDesaturation(amount: number): void {
    const brightness = 1 + (GAME_OVER_OUTRO.DESATURATED_BRIGHTNESS - 1) * amount;
    this.renderer.domElement.style.filter = amount
      ? `grayscale(${amount}) brightness(${brightness})`
      : "";
  }

  // Phaser owns the simulation and draws instruments over the WebGL world.
  // Restore the original views when the 3D context is unavailable.
  readonly render = (): void => {
    if (!this.flight) return;
    this.setWorldVisible(this.isAvailable);
    this.hud.clear();
    if (!this.showingWorld) return;
    const { player, enemies, weapons, gems, repairs, orbitals } = this.flight;
    const p = player.gameObject;
    this.chase.follow(player);
    this.effects.begin(this.seconds);
    this.drawShip(player);
    this.drawEnemies(enemies, p.z);
    for (const shot of weapons.bullets.active) {
      this.effects.streak(shot.x, shot.y, shot.z, Math.atan2(shot.directionX, -shot.directionY),
        L.beamLength, L.beamRadius, L.boltColor);
    }
    for (const shot of enemies.activeEnemyBullets) {
      const distant = Math.abs(shot.z - p.z) > FLIGHT.warningDistance;
      this.effects.orb(shot.x, shot.y, shot.z, shot.radius, distant ? L.distantColor : L.shotColor);
      if (!distant) {
        this.effects.glow(shot.x, shot.y, shot.z, shot.radius * L.haloSize, L.shellTint);
      }
    }
    for (const gem of gems.active) this.effects.orb(gem.x, gem.y, p.z, L.gemSize, L.gemColor);
    for (const repair of repairs.active) {
      this.effects.orb(repair.x, repair.y, p.z, L.repairSize * repair.crossView.alpha, L.repairColor);
    }
    for (const drone of orbitals.views) {
      if (drone.coreView.visible) this.effects.orb(drone.x, drone.y, p.z, L.pointSize, L.boltColor);
    }
    this.effects.finish();
    this.renderer.render(this.world, this.chase.lens);
    if (p.visible) {
      const { width, height } = this.scene.scale;
      this.chase.draw(this.hud, p, enemies.activeEnemies, enemies.activeEnemyBullets, width, height);
      const mouse = this.scene.input.activePointer;
      this.hud.lineStyle(1, RETICLE_FX.COLOR, RETICLE_FX.ALPHA).strokeCircle(mouse.x, mouse.y, RETICLE_FX.RADIUS);
      this.hud.fillStyle(RETICLE_FX.COLOR).fillCircle(mouse.x, mouse.y, RETICLE_FX.CENTER_DOT_RADIUS);
    }
  };

  private drawShip(player: PlayerController): void {
    const p = player.gameObject;
    this.ship.visible = p.visible;
    if (!p.visible) return;
    this.ship.material.color.setScalar(p.alpha);
    this.ship.position.set(p.x, -p.y, p.z);
    this.ship.scale.setScalar(p.displayWidth / 2);
    const roll = player.isDashing ? player.dashProgress * VIEW.dashRoll : player.lateralMovement * VIEW.bank;
    this.ship.rotation.set(0, roll, -p.rotation, "ZXY");
    const length = (player.isDashing ? L.boostLength : L.exhaustLength) *
      (1 + L.pulseAmount * Math.sin(this.time * L.pulseRate));
    for (const side of [-1, 1]) {
      const engine = this.transform.position.set(
        side * L.exhaustSpacing, -L.exhaustOffset - length / p.displayWidth, 0
      );
      this.ship.localToWorld(engine);
      this.effects.plume(engine.x, -engine.y, engine.z, p.rotation, length);
      engine.set(side * L.exhaustSpacing, -L.exhaustOffset, 0);
      this.ship.localToWorld(engine);
      this.effects.glow(engine.x, -engine.y, engine.z, L.exhaustGlow, L.exhaustColor);
    }
  }

  private drawEnemies(enemies: EnemyController, altitude: number): void {
    for (const fleet of this.fleets.values()) fleet.count = 0;
    for (const enemy of enemies.activeEnemies) {
      const fleet = this.fleets.get(enemy.typeId)!;
      const arrival = 1 - enemy.spawnRemainingMs / enemy.spawnDurationMs;
      const z = enemy.z + C.spawnDrop * (1 - arrival);
      this.transform.position.set(enemy.x, -enemy.y, z);
      this.transform.scale.setScalar(enemy.radius * Math.sqrt(arrival));
      const facing = Math.atan2(this.chase.lens.position.x - enemy.x,
        this.chase.lens.position.y + enemy.y);
      this.transform.rotation.set(C.droneTilt, 0, -facing, "ZXY");
      this.transform.rotateZ(enemy.spinRadiansPerMs ? -enemy.spinAngle : facing - enemy.spriteView.rotation);
      this.transform.updateMatrix();
      fleet.setMatrixAt(fleet.count, this.transform.matrix);
      const distant = Math.abs(enemy.z - altitude) > enemy.radius + FLIGHT.warningDistance;
      const light = enemy.hitFlashRemainingMs > 0 ? VIEW.flash : distant ? VIEW.distantBrightness : 1;
      fleet.setColorAt(fleet.count++, this.tint.setScalar(light));
      const color = ENEMY_FX_PALETTES[enemy.typeId].primary;
      this.effects.glow(enemy.x, enemy.y, z, enemy.radius * C.droneGlow, color);
      if (enemy.chargeView.visible) {
        this.effects.orb(enemy.chargeView.x, enemy.chargeView.y, z, L.chargeRadius * enemy.chargeView.alpha, L.shotColor);
      }
      if (enemy.lungeLaneView?.visible) {
        const length = enemy.lungeLaneView.displayWidth;
        this.effects.streak(enemy.x + enemy.lungeDirectionX * length / 2,
          enemy.y + enemy.lungeDirectionY * length / 2, z, enemy.spriteView.rotation,
          length, L.beamRadius, L.shotColor);
      }
    }
    for (const fleet of this.fleets.values()) {
      if (!fleet.count) continue;
      fleet.instanceMatrix.needsUpdate = true;
      if (fleet.instanceColor) fleet.instanceColor.needsUpdate = true;
    }
  }

  destroy(): void {
    this.scene.events.off(Phaser.Scenes.Events.ADDED_TO_SCENE, this.syncView);
    this.hud.destroy();
    for (const fleet of this.fleets.values()) {
      fleet.dispose();
      fleet.geometry.dispose();
    }
    this.sky.destroy();
    this.effects.destroy();
    this.grid.geometry.dispose();
    this.grid.material.dispose();
    this.orbital.geometry.dispose();
    this.ship.geometry.dispose();
    this.ship.material.dispose();
    this.material.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
