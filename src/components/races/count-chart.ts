// Geometry for the count-over-time charts on a race's results page. Lines are drawn as steps:
// a value holds until the next recorded update, so nothing is drawn between two snapshots that
// the source didn't report. A missing value breaks the line instead of bridging the gap.

export type ChartBox = { width: number; height: number };

export type Sample = { at: number; value?: number | undefined };

type Domain = { from: number; to: number; max: number };

// Rounded-up axis maximum with three or four ticks from zero: 0–1,200,000 → 0, 500k, 1M, 1.5M.
export const niceTicks = (max: number): number[] => {
  if (max <= 0) return [0];
  const rough = max / 3;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step =
    [1, 2, 2.5, 5, 10].map((factor) => factor * magnitude).find((size) => size >= rough) ??
    10 * magnitude;
  const ticks: number[] = [];
  for (let tick = 0; tick < max + step; tick += step) ticks.push(tick);
  return ticks;
};

export const domainOf = (samples: readonly Sample[], ceiling?: number): Domain | undefined => {
  const times = samples.map((sample) => sample.at);
  const values = samples.flatMap((sample) => (sample.value === undefined ? [] : [sample.value]));
  if (times.length === 0 || values.length === 0) return undefined;
  const top = niceTicks(ceiling ?? Math.max(...values)).at(-1) ?? 0;
  return { from: Math.min(...times), to: Math.max(...times), max: top };
};

const x = (at: number, domain: Domain, box: ChartBox) =>
  domain.to === domain.from
    ? box.width
    : ((at - domain.from) / (domain.to - domain.from)) * box.width;

export const yOf = (value: number, domain: Domain, box: ChartBox) =>
  domain.max === 0 ? box.height : box.height - (value / domain.max) * box.height;

const round = (value: number) => Math.round(value * 10) / 10;

// An SVG path: a step from each recorded value to the next; gaps where a value is missing.
export const stepPath = (samples: readonly Sample[], domain: Domain, box: ChartBox): string => {
  const parts: string[] = [];
  let open = false;
  for (const sample of samples) {
    if (sample.value === undefined) {
      open = false;
      continue;
    }
    const px = round(x(sample.at, domain, box));
    const py = round(yOf(sample.value, domain, box));
    parts.push(open ? `H${px}V${py}` : `M${px} ${py}`);
    open = true;
  }
  return parts.join("");
};

export const pointOf = (sample: Required<Sample>, domain: Domain, box: ChartBox) => ({
  cx: round(x(sample.at, domain, box)),
  cy: round(yOf(sample.value, domain, box)),
});
