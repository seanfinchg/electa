// Keyboard focus for the results map: one tab stop for the whole map (a roving tabindex), with
// arrow keys moving between shapes in their listed order (by state, then district) and Home/End
// jumping to the first and last. Shapes faded out by a filter or zoom are skipped.

const STEP: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

// The shape that holds the map's single tab stop: the last one focused while it's still
// reachable, otherwise the first.
export const tabStopId = (ids: readonly string[], last: string | undefined): string | undefined =>
  last !== undefined && ids.includes(last) ? last : ids[0];

// Where a key press moves focus; undefined when the key doesn't move it.
export const nextShapeId = (
  ids: readonly string[],
  current: string,
  key: string,
): string | undefined => {
  if (ids.length === 0) return undefined;
  if (key === "Home") return ids[0];
  if (key === "End") return ids.at(-1);
  const step = STEP[key];
  if (step === undefined) return undefined;
  const at = ids.indexOf(current);
  if (at === -1) return ids[0];
  return ids[Math.min(Math.max(at + step, 0), ids.length - 1)];
};
