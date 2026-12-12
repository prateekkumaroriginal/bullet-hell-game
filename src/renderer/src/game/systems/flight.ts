export type Position3 = { x: number; y: number; z: number };

export function distanceSquared(a: Position3, b: Position3): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}

export function approachAltitude(z: number, target: number, step: number): number {
  return z + Math.max(-step, Math.min(step, target - z));
}

type Bolt = Position3 & { directionX: number; directionY: number };
type Target = Position3 & { radius: number; isSpawning: boolean };

// Look down the shot's path, never sideways. Tracking only elevation keeps
// mouse aim meaningful and lets a piercing round acquire the next hull.
export function aimAltitude(bolt: Bolt, targets: readonly Target[], radius: number): number {
  let nearest = Infinity;
  let altitude = bolt.z;
  for (const target of targets) {
    if (target.isSpawning) continue;
    const x = target.x - bolt.x;
    const y = target.y - bolt.y;
    const along = x * bolt.directionX + y * bolt.directionY;
    if (along < 0 || along >= nearest) continue;
    const across = x * bolt.directionY - y * bolt.directionX;
    if (Math.abs(across) <= target.radius + radius) {
      nearest = along;
      altitude = target.z;
    }
  }
  return altitude;
}

// Closest point on the last segment, including both endpoints. A fast bolt
// can cross an entire hull between two frames without ending inside it.
export function segmentHitsSphere(
  start: Position3,
  end: Position3,
  center: Position3,
  radius: number
): boolean {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const dz = end.z - start.z;
  const lengthSquared = dx * dx + dy * dy + dz * dz;
  const x = center.x - start.x;
  const y = center.y - start.y;
  const z = center.z - start.z;
  const t = lengthSquared === 0 ? 0 :
    Math.max(0, Math.min(1, (x * dx + y * dy + z * dz) / lengthSquared));
  return (x - t * dx) ** 2 + (y - t * dy) ** 2 + (z - t * dz) ** 2 <= radius * radius;
}
