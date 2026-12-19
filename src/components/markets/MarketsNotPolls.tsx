import Link from "next/link";

// The label and explanation every prediction-market section carries, so markets are never
// mistaken for polls or for Electa's own forecast.
export const MarketsNotPolls = () => (
  <div className="flex flex-col gap-2 rounded-card border border-line bg-surface-2 p-4">
    <p className="text-sm font-semibold tracking-wide text-ink uppercase">Markets, not polls</p>
    <p className="text-sm text-muted">
      On a prediction market, traders buy and sell contracts that pay $1 if an outcome happens. A
      price of 60% means a contract on that outcome costs about 60 cents. Prices reflect
      traders&apos; bets, not surveys of voters, and they aren&apos;t forecasts by Electa. Some
      markets have little trading, so each shows how much has been traded. For what voters say, see
      the{" "}
      <Link href="/polls" className="text-accent underline underline-offset-2">
        polls
      </Link>
      .
    </p>
  </div>
);
