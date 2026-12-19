import type { CSSProperties, ReactNode } from "react";

export type HudPlateTone = "health" | "experience" | "wave" | "dash" | "boss";

/** Which edge the fill grows from. Player plates fill from the left, the wave plate from the right. */
export type HudPlateAnchor = "start" | "end";

export type HudPlateSize = "large" | "small";

type HudPlateProps = {
  anchor: HudPlateAnchor;
  children: ReactNode;
  /** Small value tucked into the bottom-right corner, e.g. the max health. */
  corner?: ReactNode;
  /** 0 to 1. */
  fill: number;
  label: string;
  size: HudPlateSize;
  tone: HudPlateTone;
  /** Shown to screen readers as the meter's value, e.g. "72 of 100". */
  valueText: string;
};

const clampFill = (fill: number): number => Math.min(1, Math.max(0, fill));

/**
 * A skewed plate whose solid colour fill is the bar itself.
 *
 * The text is drawn twice: once in the accent colour for the empty part of the
 * plate, and once in dark ink clipped to the filled part. Where the fill ends,
 * the text flips colour exactly at the edge, so it stays readable at any value.
 *
 * The fill amount is a single CSS variable (`--hud-fill`). React only writes it
 * when the value changes; the width, the text clip and the smoothing animation
 * all come from that one number in CSS, so a hit costs one style update.
 */
export const HudPlate = ({
  anchor,
  children,
  corner,
  fill,
  label,
  size,
  tone,
  valueText
}: HudPlateProps) => {
  const hasCorner = corner !== undefined;
  // The corner chip sits in each layer (outside the counter-skewed content),
  // so it keeps the plate's slant and flips colour at the fill edge too.
  const cornerChip = hasCorner ? (
    <span className="hud-plate__corner">
      <span>{corner}</span>
    </span>
  ) : null;

  return (
    <div
      aria-label={label}
      aria-valuemax={1}
      aria-valuemin={0}
      aria-valuenow={clampFill(fill)}
      aria-valuetext={valueText}
      className="hud-plate"
      data-anchor={anchor}
      data-corner={hasCorner}
      data-size={size}
      data-tone={tone}
      role="meter"
      style={{ "--hud-fill": clampFill(fill) } as CSSProperties}
    >
      <span aria-hidden="true" className="hud-plate__fill" />
      <span aria-hidden="true" className="hud-plate__layer">
        <span className="hud-plate__content">{children}</span>
        {cornerChip}
      </span>
      <span aria-hidden="true" className="hud-plate__layer hud-plate__layer--on-fill">
        <span className="hud-plate__content">{children}</span>
        {cornerChip}
      </span>
    </div>
  );
};
