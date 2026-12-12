import assert from "node:assert/strict";
import test from "node:test";
import {
  aimAltitude,
  approachAltitude,
  distanceSquared,
  segmentHitsSphere
} from "../src/renderer/src/game/systems/flight.ts";

const shot = { x: 0, y: 0, z: 0, directionX: 1, directionY: 0 };
const target = { x: 40, y: 0, z: 10, radius: 5, isSpawning: false };
const shotRadius = 2;

test("altitude separates overlapping screen positions", () => {
  const above = { ...shot, z: 12 };
  assert.equal(distanceSquared(shot, above), 144);
  assert.equal(distanceSquared(above, shot), 144);
  assert.equal(distanceSquared(shot, { x: 3, y: 4, z: 12 }), 169);
});

test("pursuit stops at the requested altitude, including after a long frame", () => {
  assert.equal(approachAltitude(0, 10, 4), 4);
  assert.equal(approachAltitude(10, -10, 4), 6);
  assert.equal(approachAltitude(10, -10, 40), -10);
  assert.equal(approachAltitude(-10, -10, 40), -10);
});

test("elevation assist takes the closest solid hull in the firing path", () => {
  const enemies = [
    { ...target, x: -1, z: 1 },
    { ...target, x: 1, z: 2, isSpawning: true },
    { ...target, x: 2, y: target.radius + shotRadius + 1, z: 3 },
    { ...target, x: 80, z: 4 },
    target
  ];
  assert.equal(aimAltitude(shot, enemies, shotRadius), target.z);
  assert.equal(aimAltitude(shot, enemies.reverse(), shotRadius), target.z);
  assert.equal(aimAltitude({ ...shot, x: 50 }, enemies, shotRadius), 4);
});

test("a perpendicular shot holds its altitude unless its edge touches a hull", () => {
  const up = { ...shot, directionX: 0, directionY: -1 };
  assert.equal(aimAltitude(up, [target], shotRadius), up.z);
  const tangent = { ...target, x: target.radius + shotRadius, y: -10 };
  assert.equal(aimAltitude(up, [tangent], shotRadius), tangent.z);
});

test("swept hits cross a hull between frames but stop at the end of the shot", () => {
  const end = { x: 80, y: 0, z: 20 };
  assert.equal(segmentHitsSphere(shot, end, target, shotRadius), true);
  assert.equal(segmentHitsSphere(shot, end, { ...target, z: -10 }, shotRadius), false);
  assert.equal(segmentHitsSphere(shot, end, { x: 120, y: 0, z: 30 }, shotRadius), false);
  assert.equal(segmentHitsSphere(shot, shot, shot, shotRadius), true);
});
