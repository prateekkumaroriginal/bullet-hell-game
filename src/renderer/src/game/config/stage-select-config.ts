import ember from "@/assets/stage-select/emberrun.webp";
import drift from "@/assets/stage-select/irondrift.webp";
import rim from "@/assets/stage-select/outerrim.webp";
import heart from "@/assets/stage-select/voidheart.webp";
import { STAGE_IDS, type StageId } from "./stage-config";

export { default as STAGE_SKY } from "@/assets/stage-select/sky.webp";

type StageArt = {
  planet: string;
  accent: string;
  /** Image height divided by disc diameter, including the transparent halo. */
  imageScale: number;
  ringed: boolean;
  tilt: number;
};

export const STAGE_ART = {
  [STAGE_IDS.STAGE_1]: {
    planet: rim, accent: "#9dccff", imageScale: 1.74, ringed: true, tilt: 0
  },
  [STAGE_IDS.STAGE_2]: {
    planet: drift, accent: "#e6ac85", imageScale: 1.1, ringed: false, tilt: 0
  },
  [STAGE_IDS.STAGE_3]: {
    planet: ember, accent: "#ff9145", imageScale: 1.16, ringed: false, tilt: 0
  },
  [STAGE_IDS.STAGE_4]: {
    planet: heart, accent: "#ff78d2", imageScale: 1.63, ringed: true, tilt: 30
  }
} as const satisfies Record<StageId, StageArt>;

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
  pickMs: 96,
  pickScale: 1.06,
  pickOpacity: 0.72,
  refusalMs: 380,
  shake: "0.53cqw"
} as const;
