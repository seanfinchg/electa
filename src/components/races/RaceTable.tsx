import { raceSummary } from "@/components/races/race-summary.ts";
import type { Race } from "@/lib/races/types.ts";

// The table that accompanies a race map: the same facts as text, one row per race, sorted by
// race name. Row ids match the map's links (`${idPrefix}-row-${state}`).
export const RaceTable = ({
  caption,
  idPrefix,
  races,
}: {
  caption: string;
  idPrefix: string;
  races: readonly Race[];
}) => (
  <div className="overflow-x-auto rounded-card border border-line bg-surface">
    <table className="w-full min-w-xl text-start text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead className="border-b border-line text-muted">
        <tr>
          <th scope="col" className="px-4 py-3 text-start font-medium">
            Race
          </th>
          <th scope="col" className="px-4 py-3 text-start font-medium">
            Status
          </th>
          <th scope="col" className="px-4 py-3 text-start font-medium">
            Leading or won
          </th>
          <th scope="col" className="px-4 py-3 text-end font-medium">
            Reporting
          </th>
        </tr>
      </thead>
      <tbody>
        {races
          .toSorted((a, b) => a.name.localeCompare(b.name))
          .map((race) => {
            const summary = raceSummary(race);
            return (
              <tr
                key={race.id}
                id={`${idPrefix}-row-${race.key.state}`}
                className="scroll-mt-24 border-b border-line last:border-b-0 target:bg-surface-2"
              >
                <th scope="row" className="px-4 py-3 text-start font-medium text-ink">
                  {summary.race}
                </th>
                <td className="px-4 py-3 text-ink">{summary.status}</td>
                <td className="px-4 py-3 text-ink">{summary.leader}</td>
                <td className="px-4 py-3 text-end text-muted tabular-nums">{summary.reporting}</td>
              </tr>
            );
          })}
      </tbody>
    </table>
  </div>
);
