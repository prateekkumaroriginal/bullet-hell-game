import ember from "@/assets/stage-select/emberrun.webp";
import drift from "@/assets/stage-select/irondrift.webp";
import rim from "@/assets/stage-select/outerrim.webp";
import heart from "@/assets/stage-select/voidheart.webp";
import { STAGE_IDS, type StageId } from "./stage-config";
import type { PlanetSurface } from "./stage-planet-config";

export { default as STAGE_SKY } from "@/assets/stage-select/sky.webp";

type StageArt = {
  /** Shown until the turning planet can be drawn, or if it cannot be. */
  planet: string;
  surface: PlanetSurface;
  accent: string;
  /** Image height divided by disc diameter, including the transparent halo. */
  imageScale: number;
  /** Image width / height. A flight measures the planet before the image loads. */
  aspectRatio: string;
  ringed: boolean;
  tilt: number;
};

export const STAGE_ART = {
  [STAGE_IDS.STAGE_1]: {
    planet: rim, surface: "clouds", accent: "#9dccff", imageScale: 1.74, aspectRatio: "860 / 683", ringed: true, tilt: 0
  },
  [STAGE_IDS.STAGE_2]: {
    planet: drift, surface: "craters", accent: "#e6ac85", imageScale: 1.1, aspectRatio: "1", ringed: false, tilt: 0
  },
  [STAGE_IDS.STAGE_3]: {
    planet: ember, surface: "lava", accent: "#ff9145", imageScale: 1.16, aspectRatio: "1", ringed: false, tilt: 0
  },
  [STAGE_IDS.STAGE_4]: {
    planet: heart, surface: "void", accent: "#ff78d2", imageScale: 1.63, aspectRatio: "860 / 574", ringed: true, tilt: 30
  }
} as const satisfies Record<StageId, StageArt>;

/** Stands in for whatever the player has not discovered yet. */
export const HIDDEN_TEXT = "???";
/** Replaces a hidden stage's own colour, which would give it away. */
export const HIDDEN_ACCENT = "#8fa6c4";

/** A hidden planet's outline, measured in planet radii. */
export const SILHOUETTE = {
  ring: { width: 2, height: 0.42, thickness: 0.32, angle: -13 }
} as const;

// Both SVG coordinates and planet positions use hundredths of the fitted map width.
export const STAGE_MAP = {
  width: 100,
  routeBleed: 25,
  half: 0.5,
  aspect: 1512 / 949,
  capacity: 4,
  digits: 2,
  curveDepth: 34,
  pagedCurveDepth: 31,
  curvature: 0.008,
  focusSpace: 16,
  disc: { idle: 10, active: 23 },
  ringedDisc: { idle: 7.4, active: 17 },
  labelOffset: 2.8,
  skyPanX: 6,
  skyPanY: 2,
  entryStaggerMs: 65,
  wheelIntervalMs: 180,
  wheelThreshold: 1,
  flightMs: 680,
  flightEasing: "cubic-bezier(.2,.75,.23,1)",
  refusalMs: 380,
  shake: "0.53cqw"
} as const;

// The levels follow an orbit over the planet. The route ends at the boss's
// docking node, and the boss itself floats just past it.
export const LEVEL_MAP = {
  first: 10.6,
  last: 79,
  maxStep: 24,
  apex: 46,
  altitude: 24,
  curvature: 0.009,
  planet: { x: 46, y: 68, diameter: 65 },
  ringedPlanet: { x: 30, y: 63, diameter: 46 }
} as const;
