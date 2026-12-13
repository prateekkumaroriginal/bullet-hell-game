import plasmaUrl from "../../../../../assets/pickups/blue-plasma.png?url";
import neonUrl from "../../../../../assets/pickups/neon.png?url";

// Frames include the halo. Display size includes this transparent padding too.
export const PICKUP_ART = {
  PLASMA: {
    key: "pickup-plasma",
    url: plasmaUrl,
    frameSize: 64,
    frameCount: 64,
    displaySize: 32,
    loopMs: 2094
  },
  NEON: {
    key: "pickup-neon",
    url: neonUrl,
    frameSize: 80,
    // The second strip contains just the fading comet, aligned frame for frame.
    frameCount: 192,
    displaySize: 60,
    loopMs: 6684
  }
} as const;

type PickupArt = (typeof PICKUP_ART)[keyof typeof PICKUP_ART];

// Drive the sheet from the pool's clock so pause and reuse need no animation timers.
export function pickupFrame(art: PickupArt, ageMs: number): number {
  return Math.floor(((ageMs % art.loopMs) * art.frameCount) / art.loopMs);
}
