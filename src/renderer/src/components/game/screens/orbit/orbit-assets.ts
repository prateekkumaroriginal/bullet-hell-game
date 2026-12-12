import { ORBIT as config } from "./orbit-config";

type Point = readonly [number, number, number];

function makeRock(random: () => number): Float32Array<ArrayBuffer> {
  const vertices: number[] = [];
  const face = (a: Point, b: Point, c: Point) => {
    const [u, v, w] = b.map((value, index) => value - a[index]);
    const [x, y, z] = c.map((value, index) => value - a[index]);
    const normal = [v * z - w * y, w * x - u * z, u * y - v * x];
    const length = Math.hypot(...normal);
    const unit = normal.map((value) => value / length);
    for (const point of [a, b, c]) vertices.push(...point, ...unit);
  };

  let previous: Point[] = [];
  for (let i = 0; i <= config.latitudeSteps; i++) {
    const latitude = (i / config.latitudeSteps - 0.5) * Math.PI;
    const layer: Point[] = [];
    for (let j = 0; j < config.longitudeSteps; j++) {
      const a = (j * Math.PI * 2) / config.longitudeSteps + i * config.twist;
      const radius =
        i === 0 || i === config.latitudeSteps
          ? 1
          : config.baseRadius + random() * config.roughness;
      layer.push([
        radius * Math.cos(latitude) * Math.cos(a),
        radius * Math.cos(latitude) * Math.sin(a) * config.rockY,
        radius * Math.sin(latitude) * config.rockZ
      ]);
    }
    for (let j = 0; j < previous.length; j++) {
      const next = (j + 1) % previous.length;
      if (i > 1) face(previous[j], previous[next], layer[j]);
      if (i < config.latitudeSteps) face(layer[j], previous[next], layer[next]);
    }
    previous = layer;
  }
  return new Float32Array(vertices);
}

export function makeOrbitAssets() {
  let seed: number = config.seed;
  const random = () => {
    seed = (seed * config.multiplier) % config.modulus;
    return seed / config.modulus;
  };
  const noise = Uint8Array.from(
    { length: config.noiseSize ** 2 },
    () => random() * config.noiseRange
  );
  const sky = document.createElement("canvas");
  sky.width = sky.height = config.skySize;
  const ctx = sky.getContext("2d");
  if (!ctx) throw new Error("Cannot create orbit star texture");
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, sky.width, sky.height);
  for (let i = 0; i < config.stars; i++) {
    const x = random() * sky.width,
      y = random() * sky.height;
    const r = config.starRadius + random() ** config.starExponent * config.starSpread;
    ctx.fillStyle = `rgba(222,236,255,${config.starOpacity + random() * config.starOpacityRange})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (i % config.haloInterval === 0) {
      const halo = config.haloRadius;
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, halo);
      gradient.addColorStop(0, "#c5e3ff");
      gradient.addColorStop(1, "transparent");
      ctx.fillStyle = gradient;
      ctx.fillRect(x - halo, y - halo, halo * 2, halo * 2);
    }
  }
  const rock = makeRock(random);
  const orbits: number[] = [];
  for (let i = 0; i < config.dustCount; i++) {
    orbits.push(
      random() * Math.PI * 2,
      config.dustOrbit + random() * config.beltWidth,
      random() * config.beltHeight + config.beltOffset,
      config.dustSize + config.dustRange * random() ** config.dustExponent
    );
  }
  for (const angle of config.rockAngles) {
    orbits.push(
      angle,
      config.rockOrbit,
      config.rockHeight,
      config.rockSize + random() * config.rockRange
    );
  }
  return { noise, sky, rock, orbits: new Float32Array(orbits) };
}
