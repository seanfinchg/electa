import type { Metadata } from "next";

import { groupContests } from "@/app/markets/markets-view.ts";
import { MarketCard } from "@/components/markets/MarketCard.tsx";
import { MarketsNotPolls } from "@/components/markets/MarketsNotPolls.tsx";
import { contestMarkets, type ContestMarkets } from "@/lib/markets/load.ts";

export const metadata: Metadata = {
  title: "Prediction markets",
  alternates: { canonical: "/markets" },
};

const MarketsPage = async () => {
  const groups = groupContests(await contestMarkets());
  return (
    <div className="flex flex-col gap-8">
      <header className="flex max-w-3xl flex-col gap-3">
        <h1 className="text-3xl font-bold tracking-tight text-ink">Prediction markets</h1>
        <p className="text-muted">
          What traders on prediction markets are paying on the 2027 and 2028 elections, as each
          market reports it, with when it last updated and how much has been traded.
        </p>
        <MarketsNotPolls />
        <p className="text-sm text-muted">
          Prices come from Polymarket&apos;s public data. Polymarket&apos;s main exchange, where
          these prices are set, doesn&apos;t accept traders in the US. Kalshi and PredictIt
          aren&apos;t shown: their terms don&apos;t clearly permit other sites to display their
          prices. Markets on the same contest appear side by side; Electa doesn&apos;t average or
          rank them.
        </p>
      </header>
      {groups.map((group) => (
        <section key={group.group} aria-labelledby={group.group} className="flex flex-col gap-5">
          <h2 id={group.group} className="text-2xl font-semibold text-ink">
            {group.title}
          </h2>
          <div className="grid gap-6 lg:grid-cols-2">
            {group.contests.map((entry) => (
              <Contest key={entry.contest.id} entry={entry} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};

const Contest = ({ entry }: { entry: ContestMarkets }) => {
  const headingId = `contest-${entry.contest.id}`;
  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-3">
      <h3 id={headingId} className="text-lg font-semibold text-ink">
        {entry.contest.name}
      </h3>
      <ContestBody entry={entry} />
    </section>
  );
};

const ContestBody = ({ entry }: { entry: ContestMarkets }) => {
  if (entry.kind === "hidden")
    return (
      <p className="rounded-card border border-line bg-surface p-5 text-muted">
        Election Day for this contest has arrived, so Electa no longer shows its markets. Results
        are shown from named sources instead.
      </p>
    );
  return entry.markets.length === 0 ? (
    <p className="rounded-card border border-line bg-surface p-5 text-muted">
      No market Electa shows covers this contest yet.
    </p>
  ) : (
    <ul className="grid gap-4">
      {entry.markets.map((market) => (
        <li key={market.result.source.id} className="min-w-0">
          <MarketCard
            id={`${entry.contest.id}-${market.result.source.id}`}
            result={market.result}
            history={market.history}
          />
        </li>
      ))}
    </ul>
  );
};

export default MarketsPage;
