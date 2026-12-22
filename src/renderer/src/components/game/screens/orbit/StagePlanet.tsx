import { useLayoutEffect, useRef } from "react";
import { PLANET, type PlanetSurface } from "@/game/config/stage-planet-config";
import type { StageId } from "@/game/config/stage-config";
import { SILHOUETTE, STAGE_ART } from "@/game/config/stage-select-config";
import { MILLISECONDS_PER_SECOND } from "@/game/config/time-config";
import { createStagePlanetRenderer } from "./stage-planet-renderer";

type View = {
  host: HTMLElement;
  context: CanvasRenderingContext2D;
  surface: PlanetSurface;
  scale: number;
  width: number;
  height: number;
};

// Both maps share one WebGL canvas, which outlives them. The surfaces are
// painted only once, and a planet keeps its angle while it flies between maps.
const views = new Set<View>();
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
let gl: WebGL2RenderingContext | null = null;
let renderer: ReturnType<typeof createStagePlanetRenderer> | null = null;
let ready = false;
let broken = false;
let frame = 0;
let previous = 0;
let turn = 0;

/** Paints the surfaces ahead of time, a little per frame, behind the title. */
export function preparePlanets() {
  if (!frame && !broken) frame = requestAnimationFrame(tick);
}

function tick(now: number) {
  frame = 0;
  try {
    renderer ??= createRenderer();
    ready ||= renderer.prepare();
  } catch (error) {
    fail(error);
    return;
  }
  const delta = Math.min(now - previous, PLANET.maxDeltaMs);
  if (ready && delta >= PLANET.frameMs) {
    previous = now;
    if (!motion.matches) turn += (PLANET.spin * delta) / MILLISECONDS_PER_SECOND;
    for (const view of views) draw(view);
  }
  if (!ready || (views.size && !motion.matches)) preparePlanets();
}

function createRenderer() {
  const canvas = document.createElement("canvas");
  gl = canvas.getContext("webgl2", { antialias: false, depth: false });
  if (!gl) throw new Error("WebGL 2 unavailable");
  canvas.addEventListener("webglcontextlost", (event) => {
    // Without this the browser never gives the context back.
    event.preventDefault();
    fail("WebGL context lost");
  });
  canvas.addEventListener("webglcontextrestored", () => {
    renderer = null;
    broken = false;
    preparePlanets();
  });
  return createStagePlanetRenderer(gl);
}

/** Planets stop turning, but the still pictures under them keep the maps usable. */
function fail(reason: unknown) {
  console.warn("Turning planets unavailable, keeping the still pictures", reason);
  broken = true;
  ready = false;
  cancelAnimationFrame(frame);
  frame = 0;
  for (const { host } of views) delete host.dataset.live;
}

function draw({ host, context, surface, scale, width, height }: View) {
  if (!gl || !renderer || !width || !height) return;
  const { canvas } = context;
  const sharpness = Math.min(window.devicePixelRatio, PLANET.maxSide / Math.max(width, height));
  const w = Math.round(width * sharpness);
  const h = Math.round(height * sharpness);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
    // Replace the old picture, including its transparent pixels.
    context.globalCompositeOperation = "copy";
  }
  // Growing only: changing the size of a WebGL canvas allocates it again.
  if (gl.canvas.width < w) gl.canvas.width = w;
  if (gl.canvas.height < h) gl.canvas.height = h;
  renderer.draw(surface, w, h, scale, turn);
  // WebGL counts from the bottom, a 2D canvas from the top.
  context.drawImage(gl.canvas, 0, gl.canvas.height - h, w, h, 0, 0, w, h);
  host.dataset.live = "true";
}

/**
 * Only the outline of a planet, for a stage that is still a secret. Drawn as
 * plain shapes, because the pictures carry a glow that blurs their edges.
 */
export function PlanetSilhouette({ stageId }: { stageId: StageId }) {
  const { aspectRatio, imageScale, ringed } = STAGE_ART[stageId];
  const { ring } = SILHOUETTE;

  return (
    <span className="stage-planet" data-hidden style={{ aspectRatio }}>
      {/* As tall as the planet's picture, so both take up the same room. */}
      <svg viewBox={`${-imageScale} ${-imageScale} ${imageScale * 2} ${imageScale * 2}`} aria-hidden="true">
        {ringed && (
          <ellipse
            rx={ring.width}
            ry={ring.height}
            strokeWidth={ring.thickness}
            transform={`rotate(${ring.angle})`}
          />
        )}
        <circle r={1} />
      </svg>
    </span>
  );
}

/** A turning planet. It fills in over a still picture as soon as it can be drawn. */
export function StagePlanet({ stageId, height, tilt }: { stageId: StageId; height?: string; tilt?: number }) {
  const host = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { planet, aspectRatio, imageScale, surface } = STAGE_ART[stageId];

  useLayoutEffect(() => {
    const element = host.current;
    const context = canvas.current?.getContext("2d");
    if (!element || !context) return;
    const view: View = {
      host: element,
      context,
      surface,
      scale: imageScale,
      width: element.offsetWidth,
      height: element.offsetHeight
    };
    const observer = new ResizeObserver(() => {
      if (view.width === element.offsetWidth && view.height === element.offsetHeight) return;
      view.width = element.offsetWidth;
      view.height = element.offsetHeight;
      if (ready) draw(view);
    });
    views.add(view);
    observer.observe(element);
    // Draw before the screen first paints, so the still picture never shows.
    if (ready) draw(view);
    preparePlanets();
    return () => {
      views.delete(view);
      observer.disconnect();
    };
  }, [surface, imageScale]);

  return (
    <span
      ref={host}
      className="stage-planet"
      style={{ aspectRatio, height, transform: tilt === undefined ? undefined : `rotate(${tilt}deg)` }}
    >
      <img alt="" src={planet} draggable={false} />
      <canvas ref={canvas} />
    </span>
  );
}
