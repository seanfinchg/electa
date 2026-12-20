import type { PollAverage } from "@/lib/polls/average.ts";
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

// The average's lines follow the marks: solid in the accent for circles, dashed ink for squares.
const LINE_CLASS: Readonly<Record<Marker, string>> = {
  circle: "stroke-accent",
  square: "stroke-ink",
};
const LINE_DASH: Readonly<Record<Marker, string | undefined>> = {
  circle: undefined,
  square: "6 4",
};

const AverageLine = ({
  marker,
  points,
}: {
  marker: Marker;
  points: readonly { x: number; y: number }[];
}) =>
  points.length === 1 ? (
    <line
      x1={(points[0]?.x ?? 0) - 6}
      x2={(points[0]?.x ?? 0) + 6}
      y1={points[0]?.y ?? 0}
      y2={points[0]?.y ?? 0}
      className={LINE_CLASS[marker]}
      strokeWidth={3}
    />
  ) : (
    <polyline
      points={points.map((point) => `${point.x},${point.y}`).join(" ")}
      fill="none"
      className={LINE_CLASS[marker]}
      strokeWidth={3}
      strokeDasharray={LINE_DASH[marker]}
      strokeLinejoin="round"
    />
  );

const LegendLine = ({ marker }: { marker: Marker }) => (
  <svg viewBox="0 0 24 12" width="24" height="12" aria-hidden="true">
    <line
      x1={0}
      x2={24}
      y1={6}
      y2={6}
      className={LINE_CLASS[marker]}
      strokeWidth={3}
      strokeDasharray={LINE_DASH[marker]}
    />
  </svg>
);

type ChartProps = {
  series: TrendSeries;
  average?: PollAverage | undefined;
  // Poll ids to mark; every poll when left out. The axes and the average don't change.
  visible?: ReadonlySet<string>;
};

// Polls over time for one matchup: one mark per poll per candidate, at the poll's last day of
// fieldwork, and Electa's average as a line where it has one (src/lib/polls/average.ts).
export const PollTrendChart = ({ series, average, visible }: ChartProps) => {
  const layout = layoutTrend(series, FRAME, average);
  const shown = layout.points.filter((point) => visible?.has(point.pollId) ?? true);
  const names = series.candidates.join(" and ");
  const summary = `Share for ${names} in ${shown.length} polls from ${formatShortDate(layout.xRange.from)} to ${formatShortDate(layout.xRange.to)}. Every poll is listed below.`;
  return (
    <figure className="flex max-w-xl flex-col gap-2">
      <ul aria-label="Legend" className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink">
        {series.candidates.map((name, index) => (
          <li key={name} className="flex items-center gap-2">
            <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
              <Mark marker={markerFor(index)} x={6} y={6} />
            </svg>
            {name}
            {layout.averageRuns.length > 0 && (
              <>
                <LegendLine marker={markerFor(index)} />
                <span className="text-muted">average</span>
              </>
            )}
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
        {layout.averageRuns.map((run) =>
          run.lines.map((points, index) => (
            <AverageLine
              key={`${series.candidates[index] ?? ""}-${points[0]?.x ?? 0}`}
              marker={markerFor(index)}
              points={points}
            />
          )),
        )}
        {shown.map((point) => (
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
        polls that asked about both {names} (the two leading names in the latest poll) are shown.
        {layout.averageRuns.length > 0
          ? " The lines are Electa's average (method below); a gap means too few recent polls."
          : " Electa's average needs more recent polls before it is drawn."}
      </figcaption>
    </figure>
  );
};
