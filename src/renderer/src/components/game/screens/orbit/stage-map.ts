import { STAGE_MAP as map } from "@/game/config/stage-select-config";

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
