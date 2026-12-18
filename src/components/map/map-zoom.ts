// View-box maths for zooming the map into a state and back, as plain functions (tested).
export type Box = readonly [number, number, number, number];

export const FULL_VIEW: Box = [0, 0, 975, 610];

// A state's box, padded and widened to the map's aspect ratio so it isn't stretched; small
// states get a minimum size so a single district isn't blown up to fill the frame.
export const zoomBoxFor = (bounds: Box, padding = 0.12, minWidth = 140): Box => {
  const [x, y, width, height] = bounds;
  const aspect = FULL_VIEW[2] / FULL_VIEW[3];
  let w = Math.max(width * (1 + padding * 2), minWidth);
  let h = Math.max(height * (1 + padding * 2), minWidth / aspect);
  if (w / h > aspect) h = w / aspect;
  else w = h * aspect;
  return [x + width / 2 - w / 2, y + height / 2 - h / 2, w, h];
};

// Ease in-out, so a zoom starts and ends gently.
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export const interpolateBox = (from: Box, to: Box, t: number): Box => {
  const k = ease(Math.min(Math.max(t, 0), 1));
  return [
    from[0] + (to[0] - from[0]) * k,
    from[1] + (to[1] - from[1]) * k,
    from[2] + (to[2] - from[2]) * k,
    from[3] + (to[3] - from[3]) * k,
  ];
};

export const boxToViewBox = (box: Box): string => box.map((n) => n.toFixed(1)).join(" ");

// How much smaller strokes must get when zoomed in, so borders keep the same on-screen width.
export const strokeScale = (box: Box): number => box[2] / FULL_VIEW[2];
