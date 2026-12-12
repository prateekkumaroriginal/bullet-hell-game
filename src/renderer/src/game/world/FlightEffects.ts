import {
  CylinderGeometry, RingGeometry, AdditiveBlending, Color, IcosahedronGeometry, InstancedMesh, MeshBasicMaterial,
  Object3D, OctahedronGeometry, PlaneGeometry, ShaderMaterial, Vector3,
  type PerspectiveCamera, type Scene
} from "three";
import { BULLET_POOL_SIZE } from "../config/bullet-config";
import { ENEMY_BULLET_POOL_SIZE } from "../config/enemy-bullet-config";
import { ENEMY_POOL_SIZE } from "../config/enemy-config";
import { EXPERIENCE_ORB_POOL_SIZE } from "../config/experience-config";
import { HEALTH_PICKUP_POOL_SIZE } from "../config/health-pickup-config";
import { CHAIN_ARC_FX } from "../config/orbital-config";
import { MILLISECONDS_PER_SECOND } from "../config/time-config";
import { LIGHTS as L } from "../config/chase-config";

const capacity = BULLET_POOL_SIZE + ENEMY_BULLET_POOL_SIZE + ENEMY_POOL_SIZE +
  EXPERIENCE_ORB_POOL_SIZE + HEALTH_PICKUP_POOL_SIZE + L.particleLimit + L.extraCapacity;

// One batch each for solid cores, elongated streaks and camera-facing light.
export class FlightEffects {
  private readonly cores = new InstancedMesh(new IcosahedronGeometry(), new MeshBasicMaterial(), capacity);
  private readonly streaks = new InstancedMesh(new OctahedronGeometry(), new MeshBasicMaterial(), capacity);
  private readonly halos = new InstancedMesh(new PlaneGeometry(), new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: `
      varying vec3 tint;
      varying vec2 coord;
      void main(){
        tint=instanceColor;
        coord=uv-.5;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 tint;
      varying vec2 coord;
      void main(){
        float r=length(coord)*2.;
        gl_FragColor=vec4(tint,pow(max(0.,1.-r),3.));
      }`
  }), capacity);
  private readonly rings = new InstancedMesh(
    new RingGeometry(1 - L.ringThickness, 1, L.ringSegments),
    new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false }),
    L.shockCount
  );
  private readonly shocks = Array.from({ length: L.shockCount }, () => ({
    position: new Vector3(), life: 0, color: 0
  }));
  private readonly arcs = Array.from({ length: CHAIN_ARC_FX.POOL_SIZE }, () => ({
    center: new Vector3(), direction: new Vector3(), life: 0, length: 0
  }));
  private readonly up = new Vector3(0, 1, 0);
  private nextArc = 0;
  private nextShock = 0;
  private readonly jets = new InstancedMesh(new CylinderGeometry(
    L.jetBase, L.jetTaper, 1, L.jetSegments
  ), new MeshBasicMaterial({
    transparent: true, blending: AdditiveBlending, opacity: L.trailOpacity, depthWrite: false
  }), L.extraCapacity);
  private readonly batches = [this.cores, this.streaks, this.halos, this.jets, this.rings];
  private readonly transform = new Object3D();
  private readonly tint = new Color();
  private readonly sparks = Array.from({ length: L.particleLimit }, () => ({
    position: new Vector3(), velocity: new Vector3(), life: 0, color: 0
  }));
  private next = 0;

  constructor(world: Scene, private readonly camera: PerspectiveCamera) {
    for (const batch of this.batches) {
      batch.frustumCulled = false;
      batch.count = 0;
      batch.setColorAt(0, this.tint);
      world.add(batch);
    }
  }

  burst(x: number, y: number, z: number, color: number, count: number = L.blastCount): void {
    for (let i = 0; i < count; i++) {
      const spark = this.sparks[this.next];
      this.next = (this.next + 1) % this.sparks.length;
      spark.position.set(x, -y, z);
      spark.velocity.randomDirection().multiplyScalar(Math.random() * L.blastSpeed);
      spark.life = L.blastLife;
      spark.color = color;
    }
  }

  shock(x: number, y: number, z: number, color: number): void {
    const shock = this.shocks[this.nextShock];
    this.nextShock = (this.nextShock + 1) % this.shocks.length;
    shock.position.set(x, -y, z);
    shock.life = L.shockLifetime;
    shock.color = color;
  }

  arc(x: number, y: number, z: number, tx: number, ty: number, tz: number): void {
    const arc = this.arcs[this.nextArc];
    this.nextArc = (this.nextArc + 1) % this.arcs.length;
    arc.center.set((tx + x) / 2, -(ty + y) / 2, (tz + z) / 2);
    arc.direction.set(tx - x, y - ty, tz - z);
    arc.length = arc.direction.length();
    arc.direction.normalize();
    arc.life = CHAIN_ARC_FX.DURATION_MS / MILLISECONDS_PER_SECOND;
  }

  clear(): void {
    for (const arc of this.arcs) arc.life = 0;
    for (const shock of this.shocks) shock.life = 0;
    for (const spark of this.sparks) spark.life = 0;
  }

  begin(delta: number): void {
    for (const batch of this.batches) batch.count = 0;
    for (const arc of this.arcs) {
      if (arc.life <= 0) continue;
      arc.life -= delta;
      this.transform.position.copy(arc.center);
      this.transform.quaternion.setFromUnitVectors(this.up, arc.direction);
      this.transform.scale.set(L.arcWidth, arc.length / 2, L.arcWidth);
      this.add(this.streaks, CHAIN_ARC_FX.COLOR);
    }
    for (const shock of this.shocks) {
      if (shock.life <= 0) continue;
      shock.life = Math.max(0, shock.life - delta);
      this.transform.position.copy(shock.position);
      this.transform.quaternion.copy(this.camera.quaternion);
      this.transform.scale.setScalar(L.shockSize * (1 - shock.life / L.shockLifetime));
      this.add(this.rings, shock.color, shock.life / L.shockLifetime);
    }
    for (const spark of this.sparks) {
      if (spark.life <= 0) continue;
      spark.life -= delta;
      if (spark.life <= 0) continue;
      const p = spark.position.addScaledVector(spark.velocity, delta);
      const color = spark.life > L.blastLife - L.hotLifetime ? L.flashColor : spark.color;
      this.orb(p.x, -p.y, p.z, L.blastRadius * spark.life / L.blastLife, color);
    }
  }

  orb(x: number, y: number, z: number, radius: number, color: number): void {
    this.transform.position.set(x, -y, z);
    this.transform.scale.setScalar(radius);
    this.transform.rotation.set(0, 0, 0);
    this.add(this.cores, color);
    this.glow(x, y, z, radius * L.haloSize, color);
  }

  glow(x: number, y: number, z: number, size: number, color: number): void {
    this.transform.position.set(x, -y, z);
    this.transform.scale.setScalar(size);
    this.transform.quaternion.copy(this.camera.quaternion);
    this.add(this.halos, color);
  }

  plume(x: number, y: number, z: number, heading: number, length: number): void {
    this.transform.position.set(x, -y, z);
    this.transform.rotation.set(0, 0, -heading);
    this.transform.scale.set(L.exhaustRadius, length, L.exhaustRadius);
    this.add(this.jets, L.exhaustColor);
    this.transform.scale.multiplyScalar(L.plumeInner);
    this.add(this.jets, L.flashColor);
    this.glow(x, y, z, L.exhaustGlow, L.exhaustColor);
  }

  streak(x: number, y: number, z: number, heading: number, length: number, radius: number, color: number): void {
    this.transform.position.set(x, -y, z);
    this.transform.scale.set(radius, length / 2, radius);
    this.transform.rotation.set(0, 0, -heading);
    this.add(this.streaks, color);
    this.glow(x, y, z, Math.min(length, L.glowLimit), color);
  }

  private add(batch: InstancedMesh, color: number, intensity = 1): void {
    if (batch.count >= batch.instanceMatrix.count) return;
    this.transform.updateMatrix();
    batch.setMatrixAt(batch.count, this.transform.matrix);
    batch.setColorAt(batch.count++, this.tint.setHex(color).multiplyScalar(intensity));
  }

  finish(): void {
    for (const batch of this.batches) {
      if (!batch.count) continue;
      batch.instanceMatrix.needsUpdate = true;
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    }
  }

  destroy(): void {
    for (const batch of this.batches) {
      batch.geometry.dispose();
      batch.material.dispose();
      batch.dispose();
    }
  }
}
