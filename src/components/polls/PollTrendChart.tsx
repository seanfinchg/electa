import { formatShare, formatShortDate } from "@/lib/polls/format.ts";
import { layoutTrend, type TrendSeries } from "@/lib/polls/trend.ts";

const FRAME = { width: 480, height: 240, pad: 36 };

// Each candidate gets a marker shape as well as a tone, so the chart reads without colour. Tones
// are neutral, not party colours: the poll source doesn't give parties.
const MARKERS = ["circle", "square"] as const;
type Marker = (typeof MARKERS)[number];

const Mark = ({ marker, x, y }: { marker: Marker; x: number; y: number }) =>
  marker === "circle" ? (
    <circle cx={x} cy={y} r={4.5} className="fill-accent stroke-surface" strokeWidth={1} />
  ) : (
    <rect
      x={x - 4}
      y={y - 4}
      width={8}
      height={8}
      className="fill-surface stroke-ink"
      strokeWidth={2}
    />
  );

const markerFor = (index: number): Marker => MARKERS[index] ?? "circle";

// Polls over time for one matchup: one mark per poll per candidate, at the poll's last day of
// fieldwork. No line or average joins them (see src/lib/polls/trend.ts).
export const PollTrendChart = ({ series }: { series: TrendSeries }) => {
  const layout = layoutTrend(series, FRAME);
  const names = series.candidates.join(" and ");
  const summary = `Share for ${names} in ${layout.points.length} polls from ${formatShortDate(layout.xRange.from)} to ${formatShortDate(layout.xRange.to)}. Every poll is listed below.`;
  return (
    <figure className="flex max-w-xl flex-col gap-2">
      <ul aria-label="Legend" className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink">
        {series.candidates.map((name, index) => (
          <li key={name} className="flex items-center gap-2">
            <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
              <Mark marker={markerFor(index)} x={6} y={6} />
            </svg>
            {name}
          </li>
        ))}
      </ul>
      <svg
        viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        className="h-auto w-full"
        aria-hidden="true"
      >
        {layout.yTicks.map((tick) => (
          <g key={tick.value}>
            <line
              x1={FRAME.pad}
              x2={FRAME.width - FRAME.pad}
              y1={tick.y}
              y2={tick.y}
              className="stroke-line"
              strokeWidth={1}
            />
            <text
              x={FRAME.pad - 6}
              y={tick.y + 4}
              textAnchor="end"
              fontSize={12}
              className="fill-muted"
            >
              {tick.value}%
            </text>
          </g>
        ))}
        <text x={FRAME.pad} y={FRAME.height - 10} fontSize={12} className="fill-muted">
          {formatShortDate(layout.xRange.from)}
        </text>
        <text
          x={FRAME.width - FRAME.pad}
          y={FRAME.height - 10}
          textAnchor="end"
          fontSize={12}
          className="fill-muted"
        >
          {formatShortDate(layout.xRange.to)}
        </text>
        {layout.points.map((point) => (
          <g key={point.pollId}>
            <title>
              {`${point.pollster}, ended ${formatShortDate(point.date)}: ${point.shares
                .map((share, index) => `${series.candidates[index] ?? ""} ${formatShare(share)}`)
                .join(", ")}`}
            </title>
            {point.ys.map((y, index) => (
              <Mark key={series.candidates[index]} marker={markerFor(index)} x={point.x} y={y} />
            ))}
          </g>
        ))}
      </svg>
      <p className="sr-only">{summary}</p>
      <figcaption className="text-sm text-muted">
        Each mark is one poll&apos;s published share, placed at its last day of fieldwork. Only
        polls that asked about both {names} (the two leading names in the latest poll) are shown. No
        average or trend line is drawn.
      </figcaption>
    </figure>
  );
};
