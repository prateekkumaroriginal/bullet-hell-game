import { useEffect, useLayoutEffect, useRef } from "react";
import { MILLISECONDS_PER_SECOND } from "@/game/config/time-config";
import { ORBIT } from "./orbit-config";
import { createOrbitRenderer } from "./orbit-renderer";

export function SilverOrbit({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const syncVisibility = useRef<(() => void) | null>(null);

  // Keep the context and shaders, but submit no frames under the stage map.
  // Redraw before the returning menu paints, even after a hidden resize.
  useLayoutEffect(() => {
    syncVisibility.current?.();
  }, [paused]);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let renderer: ReturnType<typeof createOrbitRenderer> | undefined;
    let frame = 0,
      previous = 0,
      elapsed = 0;
    let pointerX = 0,
      pointerY = 0,
      x = 0,
      y = 0;
    let lost = false;
    const render = (now: number) => {
      if (canvas.hidden || document.hidden || lost) return;
      const delta = Math.min(now - previous, ORBIT.maxDeltaMs);
      if (!renderer || !previous || delta >= ORBIT.frameMs) {
        try {
          if (!renderer) {
            const gl = canvas.getContext("webgl2", {
              alpha: false,
              antialias: false,
              depth: true
            });
            if (!gl) throw new Error("WebGL 2 unavailable");
            renderer = createOrbitRenderer(gl);
          }
          const seconds = previous && !motion.matches ? delta / MILLISECONDS_PER_SECOND : 0;
          previous = now;
          elapsed += seconds;
          const blend = 1 - Math.exp(-seconds * ORBIT.pointerResponse);
          x += (pointerX - x) * blend;
          y += (pointerY - y) * blend;
          renderer.draw(elapsed, x, y);
          if (canvas.style.visibility !== "visible") canvas.style.visibility = "visible";
        } catch (error) {
          console.warn("Silver Orbit unavailable, keeping the Phaser backdrop", error);
          renderer?.dispose();
          renderer = undefined;
          canvas.style.visibility = "hidden";
          return;
        }
      }
      if (!motion.matches) frame = requestAnimationFrame(render);
    };
    const restart = () => {
      cancelAnimationFrame(frame);
      previous = 0;
      if (!canvas.hidden && !document.hidden && !lost) frame = requestAnimationFrame(render);
    };
    const resize = () => {
      if (canvas.hidden) return;
      const width = host.clientWidth,
        height = host.clientHeight;
      if (!width || !height) return;
      const scale = Math.min(
        window.devicePixelRatio,
        ORBIT.maxWidth / width,
        ORBIT.maxHeight / height
      );
      const nextWidth = Math.round(width * scale);
      const nextHeight = Math.round(height * scale);
      if (!renderer || canvas.width !== nextWidth || canvas.height !== nextHeight) {
        canvas.width = nextWidth;
        canvas.height = nextHeight;
        restart();
      }
    };
    const move = (event: PointerEvent) => {
      if (canvas.hidden) return;
      const rect = host.getBoundingClientRect();
      pointerX = (2 * (event.clientX - rect.left)) / rect.width - 1;
      pointerY = (2 * (event.clientY - rect.top)) / rect.height - 1;
    };
    const reset = () => {
      pointerX = pointerY = 0;
    };
    const lose = (event: Event) => {
      event.preventDefault();
      lost = true;
      cancelAnimationFrame(frame);
      renderer = undefined;
      canvas.style.visibility = "hidden";
    };
    const restore = () => {
      lost = false;
      restart();
    };
    syncVisibility.current = () => {
      resize();
      cancelAnimationFrame(frame);
      previous = 0;
      if (!canvas.hidden) render(performance.now());
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", reset);
    document.addEventListener("visibilitychange", restart);
    motion.addEventListener("change", restart);
    canvas.addEventListener("webglcontextlost", lose);
    canvas.addEventListener("webglcontextrestored", restore);
    return () => {
      cancelAnimationFrame(frame);
      syncVisibility.current = null;
      observer.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", reset);
      document.removeEventListener("visibilitychange", restart);
      motion.removeEventListener("change", restart);
      canvas.removeEventListener("webglcontextlost", lose);
      canvas.removeEventListener("webglcontextrestored", restore);
      renderer?.dispose();
    };
  }, []);
  return <canvas hidden={paused} ref={ref} aria-hidden="true" />;
}
