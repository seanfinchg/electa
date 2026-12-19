import { AVERAGE_METHOD, formatAverage, type PollAverage } from "@/lib/polls/average.ts";
import { formatFieldDates, formatShortDate } from "@/lib/polls/format.ts";

const { halfLifeDays, windowDays, minPollsters } = AVERAGE_METHOD;

// Electa's average for a race, as of the last day a counted poll ended, and the method in full
// (.claude/rules/neutrality.md: averages name their method and source).
export const PollAverageSummary = ({
  average,
  candidates,
}: {
  average: PollAverage | undefined;
  candidates: readonly string[];
}) => {
  const latest = average?.latest;
  return (
    <section
      aria-labelledby="average-heading"
      className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4"
    >
      <h2 id="average-heading" className="text-xl font-semibold text-ink">
        Electa&apos;s polling average
      </h2>
      {latest === undefined ? (
        <p className="text-muted">
          Not enough recent polls for an average: it needs polls from at least {minPollsters}{" "}
          pollsters that ended within {windowDays} days of the latest one
          {candidates.length >= 2 ? `, each asking about ${candidates.join(" and ")}` : ""}.
        </p>
      ) : (
        <>
          <ul aria-label="Average" className="flex flex-wrap gap-x-6 gap-y-1">
            {candidates.map((name, index) => (
              <li key={name} className="text-ink">
                {name}{" "}
                <span className="text-lg font-semibold tabular-nums">
                  {formatAverage(latest.values[index] ?? 0)}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted">
            As of {formatFieldDates({ startDate: latest.date, endDate: latest.date })}, the last day
            a counted poll ended, from {latest.pollIds.length} polls. Names in order of the latest
            poll. This is arithmetic on published polls, not a forecast.
          </p>
        </>
      )}
      <details className="text-sm text-ink">
        <summary className="min-h-11 cursor-pointer content-center text-accent">
          How Electa calculates it
        </summary>
        <ol className="flex list-decimal flex-col gap-1 ps-5 text-muted">
          <li>
            The matchup is the two leading names in the latest poll. Only polls that asked about
            both count.
          </li>
          <li>Campaign internal polls are left out.</li>
          <li>
            A poll published for more than one group counts once: likely voters, else registered
            voters, else voters, else adults.
          </li>
          <li>
            On each day a poll ended, Electa takes polls that ended that day or in the {windowDays}{" "}
            days before, the most recent one from each pollster.
          </li>
          <li>
            Each poll&apos;s weight halves for every {halfLifeDays} days of age. Sample size
            isn&apos;t weighted. Each name&apos;s average is the weighted mean of its published
            share; shares aren&apos;t rescaled, so undecided voters and other names stay out.
          </li>
          <li>
            With fewer than {minPollsters} pollsters in that window there is no average, and the
            line on the chart breaks.
          </li>
        </ol>
        {latest !== undefined && average !== undefined && (
          <p className="mt-2 text-muted">
            The line covers {formatShortDate(average.segments[0]?.[0]?.date ?? latest.date)} to{" "}
            {formatShortDate(latest.date)}.
          </p>
        )}
      </details>
    </section>
  );
};
