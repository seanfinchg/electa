import {
  domainOf,
  niceTicks,
  stepPath,
  yOf,
  type ChartBox,
  type Sample,
} from "@/components/races/count-chart.ts";
import { formatLeadSize } from "@/lib/format/lead.ts";
import { formatTimestamp } from "@/lib/format/as-of.ts";
import { compareNames } from "@/lib/races/candidate-order.ts";
import type { Party } from "@/lib/races/types.ts";
import type { CountPoint, LeaderChange } from "@/lib/results-history/series.ts";

// How the count moved, from the snapshots Electa stored: votes counted and each leading
// candidate's share, as step lines (a value holds until the next update), with a table of every
// recorded update as the text alternative. Nothing before the first recorded update is known.

const BOX: ChartBox = { width: 600, height: 160 };

const STROKE: Readonly<Record<Party, string>> = {
  democratic: "stroke-dem",
  republican: "stroke-rep",
  independent: "stroke-ind",
  other: "stroke-ind",
};

const SWATCH: Readonly<Record<Party, string>> = {
  democratic: "border-dem",
  republican: "border-rep",
  independent: "border-ind",
  other: "border-ind",
};

// Solid for the first line, dashed for the second, so the two never rely on colour alone.
const DASH = ["", "6 4"] as const;
const SWATCH_STYLE = ["border-solid", "border-dashed"] as const;

const count = new Intl.NumberFormat("en-US");
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const share = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

type Line = { key: string; samples: readonly Sample[]; stroke: string; dash: string };

const Plot = ({
  id,
  label,
  lines,
  ceiling,
  format,
  first,
  last,
}: {
  // Unique on the page; names the svg's <title>.
  id: string;
  label: string;
  lines: readonly Line[];
  ceiling?: number;
  format: (value: number) => string;
  first: string;
  last: string;
}) => {
  const domain = domainOf(
    lines.flatMap((line) => line.samples),
    ceiling,
  );
  if (domain === undefined) return <p className="text-sm text-muted">Nothing recorded yet.</p>;
  const ticks = niceTicks(ceiling ?? domain.max);
  return (
    <figure className="flex flex-col gap-1">
      <div className="flex gap-2">
        <div
          aria-hidden="true"
          className="flex h-40 flex-col-reverse justify-between text-end text-xs tabular-nums text-muted"
        >
          {ticks.map((tick) => (
            <span key={tick} className="leading-none">
              {format(tick)}
            </span>
          ))}
        </div>
        <svg
          aria-labelledby={id}
          viewBox={`0 0 ${BOX.width} ${BOX.height}`}
          preserveAspectRatio="none"
          className="h-40 min-w-0 flex-1 overflow-visible"
        >
          <title id={id}>{label}</title>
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
          {lines.map((line) => (
            <path
              key={line.key}
              d={stepPath(line.samples, domain, BOX)}
              fill="none"
              strokeWidth="2"
              strokeDasharray={line.dash}
              aria-hidden="true"
              className={line.stroke}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
      </div>
      <figcaption className="flex justify-between ps-10 text-xs text-muted">
        <span>{formatTimestamp(first)}</span>
        <span>{formatTimestamp(last)}</span>
      </figcaption>
    </figure>
  );
};

type Contender = { name: string; party: Party };

// The candidates to chart shares for: the top two in the latest recorded update.
const contendersOf = (points: readonly CountPoint[]): Contender[] =>
  (points.at(-1)?.shares ?? [])
    .toSorted((a, b) => (b.percent ?? 0) - (a.percent ?? 0) || compareNames(a.name, b.name))
    .slice(0, 2)
    .map(({ name, party }) => ({ name, party }));

const at = (point: CountPoint) => Date.parse(point.asOf);

const shareAt = (point: CountPoint, name: string): number | undefined =>
  point.shares.find((entry) => entry.name === name)?.percent;

const shareNow = (point: CountPoint, name: string): string => {
  const percent = shareAt(point, name);
  return percent === undefined ? "share not reported" : `${share.format(percent)}% now`;
};

export const CountHistory = ({
  points,
  changes,
  source,
}: {
  points: readonly CountPoint[];
  changes: readonly LeaderChange[];
  source: string;
}) => {
  const first = points[0];
  const last = points.at(-1);
  if (first === undefined || last === undefined) {
    return (
      <p className="text-muted">
        Electa hasn&apos;t recorded any updates for this race yet. Each new update from {source} is
        kept from now on.
      </p>
    );
  }
  const contenders = contendersOf(points);
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted">
        {points.length === 1 ? "1 update" : `${points.length} updates`} recorded by Electa from{" "}
        {source}, from {formatTimestamp(first.asOf)} to {formatTimestamp(last.asOf)}. Each line
        holds its value until the next update; earlier counts weren&apos;t recorded.
      </p>

      {/* One column on phones that may shrink below the charts' 600-unit viewBox (an implicit
          grid track would grow to it and scroll sideways); two columns from lg, as before. */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section aria-labelledby="counted-chart" className="flex flex-col gap-2">
          <h3 id="counted-chart" className="font-semibold text-ink">
            Votes counted
          </h3>
          <Plot
            id="counted-plot"
            label="Votes counted over time; values in the table below"
            lines={[
              {
                key: "counted",
                samples: points.map((point) => ({ at: at(point), value: point.counted })),
                stroke: "stroke-accent",
                dash: "",
              },
            ]}
            format={(value) => compact.format(value)}
            first={first.asOf}
            last={last.asOf}
          />
        </section>

        <section aria-labelledby="share-chart" className="flex flex-col gap-2">
          <h3 id="share-chart" className="font-semibold text-ink">
            Share of the vote
          </h3>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink">
            {contenders.map((contender, index) => (
              <li key={contender.name} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`w-6 border-t-2 ${SWATCH[contender.party]} ${SWATCH_STYLE[index] ?? ""}`}
                />
                {contender.name}
                <span className="tabular-nums text-muted">{shareNow(last, contender.name)}</span>
              </li>
            ))}
          </ul>
          <Plot
            id="share-plot"
            label={`Share of the vote over time for ${contenders.map((entry) => entry.name).join(" and ")}; values in the table below`}
            lines={contenders.map((contender, index) => ({
              key: contender.name,
              samples: points.map((point) => ({
                at: at(point),
                value: shareAt(point, contender.name),
              })),
              stroke: STROKE[contender.party],
              dash: DASH[index] ?? "",
            }))}
            ceiling={100}
            format={(value) => `${value}%`}
            first={first.asOf}
            last={last.asOf}
          />
        </section>
      </div>

      <section aria-labelledby="leader-changes" className="flex flex-col gap-2">
        <h3 id="leader-changes" className="font-semibold text-ink">
          Lead changes
        </h3>
        {changes.length === 0 ? (
          <p className="text-sm text-muted">
            The candidate ahead hasn&apos;t changed in the updates Electa recorded.
          </p>
        ) : (
          <ul className="flex flex-col gap-1 text-sm text-ink">
            {changes.map((change) => (
              <li key={change.asOf}>
                {formatTimestamp(change.asOf)}: {change.to} moved ahead of {change.from}
              </li>
            ))}
          </ul>
        )}
      </section>

      <details>
        <summary className="cursor-pointer py-2 text-ink">
          Every recorded update, as a table
        </summary>
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <caption className="sr-only">Recorded updates, newest first</caption>
            <thead className="text-muted">
              <tr>
                <th scope="col" className="py-2 pe-4 text-start font-medium">
                  Update
                </th>
                <th scope="col" className="py-2 pe-4 text-end font-medium">
                  Votes counted
                </th>
                <th scope="col" className="py-2 pe-4 text-end font-medium">
                  Expected vote counted
                </th>
                {contenders.map((contender) => (
                  <th key={contender.name} scope="col" className="py-2 pe-4 text-end font-medium">
                    {contender.name}
                  </th>
                ))}
                <th scope="col" className="py-2 text-start font-medium">
                  Ahead
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line tabular-nums text-ink">
              {points.toReversed().map((point) => (
                <tr key={point.asOf}>
                  <td className="py-2 pe-4">{formatTimestamp(point.asOf)}</td>
                  <td className="py-2 pe-4 text-end">
                    {point.counted === undefined ? "Not reported" : count.format(point.counted)}
                  </td>
                  <td className="py-2 pe-4 text-end">
                    {point.percentExpected === undefined
                      ? "Not reported"
                      : `${share.format(point.percentExpected)}%`}
                  </td>
                  {contenders.map((contender) => {
                    const percent = shareAt(point, contender.name);
                    return (
                      <td key={contender.name} className="py-2 pe-4 text-end">
                        {percent === undefined ? "Not reported" : `${share.format(percent)}%`}
                      </td>
                    );
                  })}
                  <td className="py-2">
                    {point.leader === undefined
                      ? "No votes yet"
                      : `${point.leader.name}, ${formatLeadSize(point.leadPoints, point.leadVotes)}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
};
