import {
  createContext,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef
} from "react";
import { Button } from "@/components/ui/button";
import { playUiConfirmSound, playUiFocusSound } from "@/game/audio/game-audio";
import { STAGE_DEFINITIONS } from "@/game/config/stage-config";
import { STAGE_ART, STAGE_MAP as map, STAGE_SKY } from "@/game/config/stage-select-config";
import { focusHoveredItem, ScreenFrame } from "../ScreenPrimitives";
import type { stageLayout } from "./stage-map";
import "./stage-select.css";

export type MapStyle = CSSProperties & Record<`--${string}`, string | number>;
export const mapNumber = (value: number) => String(value).padStart(map.digits, "0");
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function focusMovingStop(event: PointerEvent<HTMLButtonElement>) {
  if (!event.buttons && (event.movementX || event.movementY)) focusHoveredItem(event);
}

export function refuseLockedStop(button: HTMLButtonElement) {
  if (reducedMotion()) return null;
  // Add to the centering translation, keeping the button on its route.
  return button.animate(
    ["0", `-${map.shake}`, map.shake, `-${map.shake}`, map.shake, "0"].map(translate => ({ translate })),
    { duration: map.refusalMs, composite: "add" }
  );
}

export function focusStop(button: HTMLButtonElement | null | undefined) {
  if (!button || document.activeElement === button) return;
  button.focus({ preventScroll: true });
  playUiFocusSound();
}

type FlightOrigin = { screen: string; planet: DOMRect };

const FlightContext = createContext<RefObject<FlightOrigin | null> | null>(null);

/**
 * Lets one map hand its planet to the other. It unmounts with the maps, so a
 * map opened from the title or a result screen has nothing to fly from.
 */
export function MapFlight({ children }: { children: ReactNode }) {
  const origin = useRef<FlightOrigin | null>(null);

  // A preloaded file still loads asynchronously the first time a new image
  // reuses it, which would blink the planet out as its first flight starts.
  useEffect(() => {
    for (const { planet } of Object.values(STAGE_ART)) new Image().src = planet;
  }, []);

  return <FlightContext value={origin}>{children}</FlightContext>;
}

/**
 * Starts this map's planet where the last map drew it. The measurements come
 * from the screen, so turning back halfway through a flight stays smooth.
 */
function usePlanetFlight(screen: string) {
  const root = useRef<HTMLDivElement>(null);
  const origin = useContext(FlightContext);

  useLayoutEffect(() => {
    const frame = root.current;
    if (!frame || !origin) return;
    const from = origin.current;
    origin.current = null;
    // Strict Mode runs this effect twice. Never fly from this map to itself.
    if (from && from.screen !== screen && !reducedMotion()) flyPlanet(frame, from.planet);
    return () => {
      const planet = findPlanet(frame)?.image.getBoundingClientRect();
      origin.current = planet ? { screen, planet } : null;
    };
  }, [origin, screen]);

  return root;
}

function findPlanet(root: HTMLElement) {
  const planet = root.querySelector<HTMLElement>("[data-flight-planet]");
  const image = planet?.querySelector(".stage-planet");
  return planet && image ? { planet, image } : null;
}

function flyPlanet(root: HTMLElement, from: DOMRect) {
  const found = findPlanet(root);
  if (!found) return;
  const { planet, image } = found;
  // Replaces the planet's own entry animation, which would skew the measurement.
  planet.dataset.arriving = "true";
  const to = image.getBoundingClientRect();
  if (!from.width || !to.width) return;
  const x = from.x - to.x + (from.width - to.width) * map.half;
  const y = from.y - to.y + (from.height - to.height) * map.half;
  planet.animate(
    [{ transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})` }, { transform: "none" }],
    { duration: map.flightMs, easing: map.flightEasing }
  );
}

type MapFrameProps = {
  /** Tells the two maps apart, so a planet only flies between them. */
  screen: string;
  heading: ReactNode;
  back: string;
  onBack: () => void;
  stageIndex: number;
  onStep: (direction: number) => void;
  children: ReactNode;
  style?: MapStyle;
};

export function MapFrame({ screen, heading, back, onBack, stageIndex, onStep, children, style }: MapFrameProps) {
  const wheelUntil = useRef(0);
  const root = usePlanetFlight(screen);
  const pan = map.half - stageIndex / Math.max(1, STAGE_DEFINITIONS.length - 1);

  return (
    <ScreenFrame className="stage-select-map">
      <div
        className="stage-map__sky"
        style={{
          backgroundImage: `url(${STAGE_SKY})`,
          transform: `translate(${pan * map.skyPanX}cqw, ${pan * map.skyPanY}cqh)`
        }}
      />
      <div
        ref={root}
        className="stage-map"
        style={{ aspectRatio: map.aspect, width: `min(100cqw, ${map.aspect * map.width}cqh)`, ...style }}
        onMouseDown={event => {
          if (!(event.target as Element).closest("button")) event.preventDefault();
        }}
        onWheel={event => {
          const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
          const now = performance.now();
          if (event.ctrlKey || Math.abs(delta) < map.wheelThreshold || now < wheelUntil.current) return;
          wheelUntil.current = now + map.wheelIntervalMs;
          onStep(Math.sign(delta));
        }}
      >
        {children}
        <header className="stage-map__header">
          {heading}
          {/* Not a ScreenButton: both maps put this button in the same place, so
              after a click the new one would take focus from a resting mouse. */}
          <Button
            data-screen-button="true"
            size="screen"
            variant="screen"
            onPointerMove={focusMovingStop}
            onClick={() => {
              playUiConfirmSound();
              onBack();
            }}
          >
            {back}
          </Button>
        </header>
      </div>
    </ScreenFrame>
  );
}

export function Route({
  layout,
  frontier
}: {
  layout: ReturnType<typeof stageLayout>;
  frontier: number;
}) {
  const cut = layout.progressEnd(frontier);
  const viewBox = `0 0 ${map.width} ${map.width / map.aspect}`;

  return (
    <svg className="stage-map__route" viewBox={viewBox} aria-hidden="true">
      <defs>
        <clipPath id="stage-map-progress">
          <rect
            x={layout.left}
            width={layout.right - layout.left}
            height="100%"
            style={{ transform: `translateX(${cut - layout.right}%)` }}
          />
        </clipPath>
      </defs>
      <path className="stage-map__ahead" d={layout.path} />
      <g clipPath="url(#stage-map-progress)">
        <path className="stage-map__trail" d={layout.path} />
        <path className="stage-map__flown" d={layout.path} />
      </g>
      {layout.markers.map(({ x, y, index }) => (
        <circle
          key={index}
          cx={x}
          cy={y}
          data-cleared={frontier < 0 || index < frontier}
        />
      ))}
    </svg>
  );
}
