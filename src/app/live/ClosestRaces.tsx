import type { ClosestRace } from "@/app/live/dashboard.ts";
import { CandidateBars } from "@/components/races/CandidateBars.tsx";

const points = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const count = new Intl.NumberFormat("en-US");

const leadText = (race: ClosestRace): string => {
  const lead = `Lead: ${points.format(race.leadPoints)} points`;
  return race.leadVotes === undefined ? lead : `${lead} (${count.format(race.leadVotes)} votes)`;
};

// The uncalled races with the smallest lead so far, with the top two candidates and how much of
// the expected vote is counted.
export const ClosestRaces = ({ races }: { races: readonly ClosestRace[] }) =>
  races.length === 0 ? (
    <p className="text-muted">No uncalled races have votes counted right now.</p>
  ) : (
    <ol className="flex flex-col gap-3">
      {races.map((race) => (
        <li key={race.id} className="rounded-card border border-line bg-surface p-4">
          <article aria-label={race.detail.title} className="flex flex-col gap-2">
            <header className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h3 className="font-semibold text-ink">
                <a href={race.href} className="underline-offset-2 hover:underline">
                  {race.detail.title}
                </a>
              </h3>
              <span className="text-xs text-muted">{race.office} · not yet called</span>
            </header>
            <CandidateBars candidates={race.detail.candidates} limit={2} />
            <p className="text-sm text-ink">
              {leadText(race)}
              <span className="text-muted">
                {" · "}
                {race.detail.percentReporting === undefined
                  ? "share counted not reported"
                  : `${points.format(race.detail.percentReporting)}% of expected vote counted`}
              </span>
            </p>
          </article>
        </li>
      ))}
    </ol>
  );
