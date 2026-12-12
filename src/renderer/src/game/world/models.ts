import {
  CylinderGeometry, BoxGeometry, BufferAttribute, BufferGeometry, Color, IcosahedronGeometry,
  OctahedronGeometry, TorusGeometry
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { type EnemyTypeId } from "../config/enemy-config";
import { ENEMY_FX_PALETTES, PLAYER_FX } from "../config/fx-config";
import { ARMOUR, DRONE, FIGHTER, STATION } from "../config/world-config";

const FULL_TURN = Math.PI * 2;

// Bake colour and transforms once so each hull can be drawn in a single batch.
class Model {
  private readonly parts: BufferGeometry[] = [];

  add(shape: BufferGeometry, tint: number): BufferGeometry {
    const part = shape.index ? shape.toNonIndexed() : shape;
    const color = new Color(tint);
    const vertexCount = part.getAttribute("position").count;
    const colors = new Float32Array(vertexCount * 3);
    for (let i = 0; i < vertexCount; i++) {
      color.toArray(colors, i * 3);
    }
    part.setAttribute("color", new BufferAttribute(colors, 3));
    this.parts.push(part);
    return part;
  }

  ring(radius: number, tube: number, tint: number, segments: number = STATION.segments): BufferGeometry {
    return this.add(new TorusGeometry(radius, tube, STATION.tubeSegments, segments), tint);
  }

  build(): BufferGeometry {
    return mergeGeometries(this.parts);
  }
}

export function fighter(): BufferGeometry {
  const model = new Model();
  const f = FIGHTER;
  model.add(new OctahedronGeometry(), f.silver).scale(...f.hull);
  model.add(new IcosahedronGeometry(), f.graphite).scale(...f.spine).translate(...f.spinePosition);
  for (let i = 0; i < f.ventCount; i++) {
    model.add(new BoxGeometry(...f.ventSize), f.armour)
      .translate(0, f.ventStart + i * f.ventGap, f.ventHeight);
  }
  model.add(new IcosahedronGeometry(1, 1), f.glass).scale(...f.canopy).translate(...f.canopyPosition);
  for (const side of [-1, 1]) {
    const mount = (part: BufferGeometry, [x, y, z]: readonly number[]) =>
      part.translate(side * x, y, z);
    mount(model.add(new OctahedronGeometry(), f.silver)
      .scale(...f.wing).rotateZ(side * f.wingSweep), f.wingPosition);
    mount(model.add(new OctahedronGeometry(), f.steel)
      .scale(...f.blade).rotateZ(side * f.bladeSweep), f.bladePosition);
    mount(model.add(new OctahedronGeometry(), f.silver)
      .scale(...f.seam).rotateZ(side * f.bladeSweep), f.seamPosition);
    mount(model.add(new OctahedronGeometry(), f.armour).scale(...f.tip), f.tipPosition);
    mount(model.add(new OctahedronGeometry(), f.graphite)
      .scale(...f.fin).rotateX(-f.finSweep).rotateY(side * f.finCant), f.finPosition);
    mount(model.add(new IcosahedronGeometry(), f.armour).scale(...f.engine), f.enginePosition);
    mount(model.add(new CylinderGeometry(...f.nozzle), f.graphite), f.nozzlePosition);
    mount(model.add(new CylinderGeometry(...f.turbine), PLAYER_FX.COLOR), f.nozzlePosition);
    mount(model.add(new OctahedronGeometry(), PLAYER_FX.ACCENT_COLOR).scale(...f.stripe), f.stripePosition);
  }
  return model.build();
}

export function drone(type: EnemyTypeId, boss: boolean): BufferGeometry {
  const model = new Model();
  const { primary, secondary } = ENEMY_FX_PALETTES[type];
  const [count, sweep, width, length] = ARMOUR[type];
  model.add(new IcosahedronGeometry(), DRONE.graphite).scale(...DRONE.core);
  model.add(new IcosahedronGeometry(), secondary)
    .scale(...DRONE.lens).translate(0, 0, DRONE.lensHeight);
  model.ring(DRONE.collar, DRONE.trim, primary, STATION.hullSegments).translate(0, 0, DRONE.lensHeight);

  for (let i = 0; i < count; i++) {
    const angle = FULL_TURN * i / count;
    const plate = model.add(new OctahedronGeometry(), primary)
      .scale(width, length, DRONE.plateThickness).rotateZ(sweep);
    model.add(plate.clone(), secondary)
      .scale(DRONE.inlayScale, DRONE.inlayScale, DRONE.inlayScale)
      .translate(0, DRONE.plateDistance, DRONE.inlayHeight).rotateZ(angle);
    plate.translate(0, DRONE.plateDistance, 0).rotateZ(angle);
  }
  if (boss) {
    model.ring(DRONE.bossCollar, DRONE.bossTrim, secondary, STATION.hullSegments).translate(0, 0, DRONE.bossHeight);
  }
  return model.build();
}

export function station(): BufferGeometry {
  const model = new Model();
  const s = STATION;
  model.ring(1, s.rail, s.spine);
  model.ring(s.innerTrack, s.track, s.light);
  model.ring(s.outerTrack, s.track, s.light);
  model.ring(s.hubRadius, s.hubTube, s.spine).translate(0, 0, s.hubDepth);
  model.ring(s.hubRadius, s.track, s.light).translate(0, 0, s.hubDepth + s.hubTube);
  for (let i = 0; i < s.panels; i++) {
    const angle = FULL_TURN * i / s.panels;
    model.add(new BoxGeometry(...s.panelSize), s.plate).translate(0, 1, 0).rotateZ(angle);
    model.add(new BoxGeometry(...s.beaconSize), s.light)
      .translate(0, 1, s.beaconHeight).rotateZ(angle);
    if (i % s.towerInterval === 0) {
      model.add(new BoxGeometry(...s.towerSize), s.spine).translate(0, 1, 0).rotateZ(angle);
      model.add(new BoxGeometry(...s.towerCap), s.light)
        .translate(0, 1, s.towerHeight).rotateZ(angle);
    }
    if (i % s.spokeInterval === 0) {
      model.add(new BoxGeometry(...s.spokeSize), s.spine)
        .rotateX(Math.atan2(-s.hubDepth, s.spokeSize[1]))
        .translate(0, 1 - s.spokeOffset, s.hubDepth / 2).rotateZ(angle);
    }
  }
  return model.build();
}
