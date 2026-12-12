// Altitude uses the same units as horizontal travel and collision radii.
export const FLIGHT = {
  ceiling: 96,
  climbSpeed: 170,
  pursuitSpeed: 105,
  enemyShotClimbSpeed: 300,
  playerShotClimbSpeed: 1100,
  warningDistance: 34,
  distantAlpha: 0.22,
  distantTint: 0x66afff,
  coreRadius: 3,
  gaugeOffset: 36,
  gaugeHalfHeight: 24,
  gaugeWidth: 2,
  gaugeTick: 4,
  gaugeAlpha: 0.55,
  gaugeColor: 0xc6daed
} as const;
