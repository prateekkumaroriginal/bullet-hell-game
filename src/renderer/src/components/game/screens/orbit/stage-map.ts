import { LEVEL_MAP as orbit, STAGE_MAP as map } from "@/game/config/stage-select-config";

const center = map.width * map.half;

// Keep the page still while exploring the visible planets. Crossing an edge
// brings the next group into view with some of the previous route for context.
export function pageStart(active: number, count: number, previous?: number) {
  if (previous !== undefined && active >= previous && active < previous + map.capacity) {
    return previous;
  }
  return Math.max(0, Math.min(count - map.capacity, active - Math.floor(map.capacity * map.half)));
}

export function stageLayout(count: number, active: number, start: number) {
  const visible = Math.min(count, map.capacity);
  const step = (map.width - map.focusSpace) / visible;
  const depth = count > map.capacity ? map.pagedCurveDepth : map.curveDepth;
  const height = (x: number) => depth - map.curvature * (x - center) ** 2;
  const position = (index: number) => {
    const offset = index === active ? map.focusSpace * map.half : index > active ? map.focusSpace : 0;
    const x = (index - start + map.half) * step + offset;
    return { x, y: height(x) };
  };

  // The quadratic's midpoint sits halfway between the end height and the
  // control height. Use the same parabola for the route and the discs.
  const left = -map.routeBleed;
  const right = map.width + map.routeBleed;
  const edge = height(left);
  const control = depth + (depth - edge);
  const path = `M${left} ${edge} Q${center} ${control} ${right} ${edge}`;
  const markers = Array.from({ length: visible - 1 }, (_, slot) => {
    const index = start + slot;
    const x = (position(index).x + position(index + 1).x) * map.half;
    return { x, y: height(x), index };
  });
  const progressEnd = (frontier: number) => {
    if (frontier < 0 || frontier >= start + visible) return right;
    return frontier < start ? left : position(frontier).x;
  };
  return { position, path, markers, left, right, progressEnd };
}

// Anchored at the boss. A short stage starts further along the orbit instead
// of stretching a few stops across the whole screen.
export function levelLayout(count: number) {
  const left = -map.routeBleed;
  const right = orbit.last;
  const step = Math.min(orbit.maxStep, (right - orbit.first) / Math.max(1, count - 1));
  const height = (x: number) => orbit.altitude + orbit.curvature * (x - orbit.apex) ** 2;
  const position = (index: number) => {
    const x = right - (count - 1 - index) * step;
    return { x, y: height(x) };
  };

  // A quadratic curve passes halfway between its control point and the middle
  // of its two ends, so this control point draws exactly the parabola above.
  const middle = (left + right) * map.half;
  const control = height(middle) / map.half - (height(left) + height(right)) * map.half;
  const path = `M${left} ${height(left)} Q${middle} ${control} ${right} ${height(right)}`;
  const markers = Array.from({ length: count - 1 }, (_, index) => {
    const x = position(index).x + step * map.half;
    return { x, y: height(x), index };
  });
  const progressEnd = (frontier: number) => (frontier < 0 ? right : position(frontier).x);
  return { position, path, markers, left, right, progressEnd };
}
