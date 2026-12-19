import type { Sample } from "@/components/races/count-chart.ts";
import { formatPrice } from "@/components/markets/market-view.ts";
import type { MarketPriceSeries } from "@/lib/markets/types.ts";

// Prices as chart samples: milliseconds and percent (0–100), so the axis reads like the card.
export const toSamples = (series: MarketPriceSeries): readonly Sample[] =>
  series.points.map((point) => ({ at: Date.parse(point.at), value: point.price * 100 }));

const day = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
  year: "numeric",
});

// Bucket dates are UTC days, so they're shown as UTC dates, not shifted into a time zone.
export const formatDay = (at: string): string => day.format(new Date(at));

// The chart's text alternative: where each outcome's price started and where it is now.
export const historySummary = (series: readonly MarketPriceSeries[]): string =>
  series
    .flatMap((entry) => {
      const first = entry.points[0];
      const last = entry.points.at(-1);
      if (first === undefined || last === undefined) return [];
      return [
        `${entry.label}: ${formatPrice(first.price)} on ${formatDay(first.at)}, ${formatPrice(last.price)} on ${formatDay(last.at)}.`,
      ];
    })
    .join(" ");

// The span the chart covers, or undefined when there is nothing to draw.
export const historySpan = (
  series: readonly MarketPriceSeries[],
): { first: string; last: string } | undefined => {
  const times = series.flatMap((entry) => entry.points.map((point) => point.at)).toSorted();
  const first = times[0];
  const last = times.at(-1);
  return first === undefined || last === undefined ? undefined : { first, last };
};
