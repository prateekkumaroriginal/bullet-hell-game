import { MILLISECONDS_PER_SECOND } from "./time-config";

/** Matches the surface kinds in stage-planet.frag. */
export const PLANET_SURFACES = { clouds: 0, craters: 1, lava: 2, void: 3 } as const;
export type PlanetSurface = keyof typeof PLANET_SURFACES;

export const PLANET = {
  /** The title planet moves at the same frame rate. */
  frameMs: MILLISECONDS_PER_SECOND / 30,
  maxDeltaMs: 75,
  /** Radians per second. One turn takes about 74 seconds. */
  spin: 0.085,
  /** The longest side of one picture, in real pixels. */
  maxSide: 1600,
  /** Paint each texture in strips, so no single frame has much to do. */
  strips: 4,
  anisotropy: 8,
  /** The black disc is smaller than a planet of the same size. */
  voidRadius: 0.83
} as const;

type Texture = { layer: number; width: number; height: number };
const map = { width: 2048, height: 1024 };

/** Every texture that stage-planet-bake.frag paints. `layer` picks what it paints. */
export const RING_TEXTURE: Texture = { layer: 6, width: 2048, height: 1 };
export const PLANET_LOOKS = {
  clouds: { surface: { layer: 0, ...map }, relief: null, axis: [-0.4, 0.86, 0.33] },
  craters: { surface: { layer: 1, ...map }, relief: { layer: 2, ...map }, axis: [0.28, 0.93, 0.24] },
  lava: { surface: { layer: 3, ...map }, relief: { layer: 4, ...map }, axis: [-0.22, 0.95, 0.22] },
  void: { surface: { layer: 5, width: 1024, height: 1024 }, relief: null, axis: [0, 1, 0] }
} as const satisfies Record<
  PlanetSurface,
  { surface: Texture; relief: Texture | null; axis: readonly [number, number, number] }
>;
