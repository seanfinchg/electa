import {
  formatPrice,
  formatVolume,
  notShownNote,
  splitOutcomes,
} from "@/components/markets/market-view.ts";
import { MarketHistoryChart } from "@/components/markets/MarketHistoryChart.tsx";
import { ShareBar } from "@/components/ui/ShareBar.tsx";
import { SourceBadge } from "@/components/ui/SourceBadge.tsx";
import { SourceUnavailable } from "@/components/ui/SourceUnavailable.tsx";
import { formatTimestamp } from "@/lib/format/as-of.ts";
import type { Market, MarketPriceSeries } from "@/lib/markets/types.ts";
import type { SourceResult } from "@/lib/sources/fetch-source.ts";

// One market from one source, with each outcome's price as the market reports it. Cards for the
// same contest sit side by side; they are never averaged or ranked against each other.
export const MarketCard = ({
  id,
  result,
  history,
}: {
  // Unique on the page, for the chart's label.
  id: string;
  result: SourceResult<Market>;
  history?: SourceResult<readonly MarketPriceSeries[]> | undefined;
}) => {
  if (!result.ok) return <SourceUnavailable source={result.source} reason={result.reason} />;
  const market = result.data;
  const { shown, notShown } = splitOutcomes(market.outcomes);
  const note = notShownNote(notShown);
  return (
    <article className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5 shadow-card">
      <header className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-muted">{market.source.name}</p>
        <h4 className="text-base font-semibold text-ink">{market.title}</h4>
        <p className="text-sm text-muted">
          {formatVolume(market.volume)}
          {market.updatedAt === null
            ? ""
            : ` · market updated ${formatTimestamp(market.updatedAt)}`}
        </p>
      </header>
      {shown.length === 0 ? (
        <p className="text-muted">No outcomes are open for trading on this market right now.</p>
      ) : (
        <ul aria-label="Prices" className="flex flex-col gap-3">
          {shown.map((outcome) => (
            <li key={outcome.label}>
              <ShareBar
                label={outcome.label}
                value={formatPrice(outcome.price)}
                percent={outcome.price * 100}
                tone={outcome.party ?? "neutral"}
              />
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted">
        Price of a &ldquo;yes&rdquo; contract as {market.source.name} shows it. Ordered by price,
        highest first. {note}
      </p>
      {history === undefined ? null : <MarketHistoryChart id={`${id}-history`} result={history} />}
      <div className="flex flex-col gap-1">
        <a
          href={market.url}
          rel="noopener noreferrer"
          className="text-sm text-accent underline underline-offset-2"
        >
          See this market on {market.source.name}
        </a>
        <SourceBadge source={market.source} asOf={result.asOf} />
      </div>
    </article>
  );
};
