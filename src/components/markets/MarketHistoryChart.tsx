import {
  formatDay,
  historySpan,
  historySummary,
  toSamples,
} from "@/components/markets/history-chart.ts";
import {
  domainOf,
  niceTicks,
  stepPath,
  yOf,
  type ChartBox,
} from "@/components/races/count-chart.ts";
import type { MarketPriceSeries } from "@/lib/markets/types.ts";
import type { Party } from "@/lib/races/types.ts";
import type { SourceResult } from "@/lib/sources/fetch-source.ts";

const BOX: ChartBox = { width: 600, height: 120 };

// Party colours only where the market names the party; candidates are drawn in ink. The first
// line is solid and the second dashed, so the chart never relies on colour alone.
const STROKE: Readonly<Record<Party | "neutral", string>> = {
  democratic: "stroke-dem",
  republican: "stroke-rep",
  independent: "stroke-ind",
  other: "stroke-ind",
  neutral: "stroke-ink",
};
const SWATCH: Readonly<Record<Party | "neutral", string>> = {
  democratic: "border-dem",
  republican: "border-rep",
  independent: "border-ind",
  other: "border-ind",
  neutral: "border-ink",
};
const DASH = ["", "6 4"] as const;
const SWATCH_STYLE = ["border-solid", "border-dashed"] as const;

// Daily prices for the market's two highest-priced outcomes, as steps (a day's price holds until
// the next), from 0 to 100%. Its text alternative gives each outcome's first and latest price.
export const MarketHistoryChart = ({
  id,
  result,
}: {
  // Unique on the page; names the chart's <title>.
  id: string;
  result: SourceResult<readonly MarketPriceSeries[]>;
}) => {
  if (!result.ok)
    return <p className="text-sm text-muted">Price history isn&apos;t available right now.</p>;
  const series = result.data;
  const span = historySpan(series);
  const samples = series.map(toSamples);
  const domain = domainOf(samples.flat(), 100);
  if (span === undefined || domain === undefined) return null;
  const ticks = niceTicks(100);
  return (
    <figure className="flex flex-col gap-2">
      <ul aria-label="Legend" className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink">
        {series.map((entry, index) => (
          <li key={entry.label} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`inline-block w-5 border-t-2 ${SWATCH[entry.party ?? "neutral"]} ${SWATCH_STYLE[index] ?? "border-solid"}`}
            />
            {entry.label}
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <div
          aria-hidden="true"
          className="flex h-28 flex-col-reverse justify-between text-end text-xs tabular-nums text-muted"
        >
          {ticks.map((tick) => (
            <span key={tick} className="leading-none">
              {tick}%
            </span>
          ))}
        </div>
        <svg
          aria-labelledby={id}
          viewBox={`0 0 ${BOX.width} ${BOX.height}`}
          preserveAspectRatio="none"
          className="h-28 min-w-0 flex-1 overflow-visible"
        >
          <title id={id}>{`Daily price history. ${historySummary(series)}`}</title>
          {ticks.map((tick) => (
            <line
              key={tick}
              x1="0"
              x2={BOX.width}
              y1={yOf(tick, domain, BOX)}
              y2={yOf(tick, domain, BOX)}
              aria-hidden="true"
              className="stroke-line"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {series.map((entry, index) => (
            <path
              key={entry.label}
              d={stepPath(samples[index] ?? [], domain, BOX)}
              fill="none"
              strokeWidth="2"
              strokeDasharray={DASH[index] ?? ""}
              aria-hidden="true"
              className={STROKE[entry.party ?? "neutral"]}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
      </div>
      <figcaption className="flex justify-between ps-10 text-xs text-muted">
        <span>{formatDay(span.first)}</span>
        <span>{formatDay(span.last)}</span>
      </figcaption>
      <p className="text-xs text-muted">
        Daily prices from {result.source.name} for the two highest-priced outcomes now.
      </p>
    </figure>
  );
};
