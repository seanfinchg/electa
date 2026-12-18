import type { LegendItem, ShapeStyle, Tone } from "@/components/map/tones.ts";
import { stateByPostal } from "@/lib/geo/states.ts";
import type { PresidentYear, StatePresidentResult } from "@/lib/history/president.ts";
import type { Party } from "@/lib/races/types.ts";

// Text and map styling for the presidential results pages (/president/<year> and
// /president/state/<st>). The map shows who had the most votes in each state, which is a past
// popular-vote result, not an electoral-vote count (see ELECTORS_NOTE).

export const ELECTORS_NOTE =
  "Electoral votes aren't shown here. Most states give all their electors to the candidate with the most votes, but Maine and Nebraska award some by congressional district and the dataset has no district results, and a few electors have voted against their state's result. The National Archives publishes the official electoral count.";

export const METHOD_NOTE =
  "Shares are of all votes cast for anyone in the state, as the dataset counts them (over- and undervotes left out). The margin is the leader's share minus the runner-up's. National figures add up the states; candidates under 1% in a state are counted there as other votes, so candidates are listed nationally only above 1%.";

const percent = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const whole = new Intl.NumberFormat("en-US");

export const formatShare = (share: number): string => `${percent.format(share)}%`;
export const formatVotes = (votes: number): string => whole.format(votes);
export const formatMargin = (points: number | undefined): string =>
  points === undefined ? "–" : `${percent.format(points)} pts`;

export const stateName = (postal: string): string => stateByPostal(postal)?.name ?? postal;

export const yearHref = (year: number): string => `/president/${year}`;
export const stateHref = (postal: string): string => `/president/state/${postal.toLowerCase()}`;

export const archivesHref = (year: number): string =>
  `https://www.archives.gov/electoral-college/${year}`;

export const parseYearParam = (value: string, years: readonly number[]): number | undefined =>
  /^\d{4}$/.test(value) && years.includes(Number(value)) ? Number(value) : undefined;

// States by name (postal codes sort Missouri before Mississippi).
export const byStateName = (states: readonly StatePresidentResult[]): StatePresidentResult[] =>
  states.toSorted((a, b) => stateName(a.state).localeCompare(stateName(b.state)));

const PARTY_TONE: Readonly<Record<Party, Tone>> = {
  democratic: "dem",
  republican: "rep",
  independent: "ind",
  other: "ind",
};

// "Pennsylvania: most votes for Donald J. Trump (Republican), 50.4% to 48.7% for Kamala D.
// Harris (Democratic)." Read by screen readers and shown on hover, so colour never stands alone.
export const stateLabel = (result: StatePresidentResult): string => {
  const [leader, runnerUp] = result.candidates;
  const name = stateName(result.state);
  if (leader === undefined) return `${name}: no result in the dataset`;
  const lead = `${name}: most votes for ${leader.name} (${leader.partyLabel}), ${formatShare(leader.share)}`;
  return runnerUp === undefined
    ? `${lead}.`
    : `${lead} to ${formatShare(runnerUp.share)} for ${runnerUp.name} (${runnerUp.partyLabel}).`;
};

export const shapeStyles = (year: PresidentYear): Record<string, ShapeStyle & { href: string }> =>
  Object.fromEntries(
    year.states.flatMap((result) => {
      const [leader] = result.candidates;
      if (leader === undefined) return [];
      return [
        [
          result.state,
          {
            tone: PARTY_TONE[leader.party],
            label: stateLabel(result),
            href: stateHref(result.state),
          },
        ],
      ];
    }),
  );

const LEGEND_LABEL: Readonly<Record<Tone, string>> = {
  dem: "Democratic candidate had the most votes",
  rep: "Republican candidate had the most votes",
  ind: "Another candidate had the most votes",
  "dem-soft": "",
  "rep-soft": "",
  "ind-soft": "",
  uncalled: "",
  "no-race": "No result in the dataset",
};

// Counts of states (DC included) by the leading candidate's party; most states first, so neither
// party is always listed first.
export const legend = (year: PresidentYear): LegendItem[] => {
  const counts = new Map<Tone, number>();
  for (const result of year.states) {
    const [leader] = result.candidates;
    const tone = leader === undefined ? "no-race" : PARTY_TONE[leader.party];
    counts.set(tone, (counts.get(tone) ?? 0) + 1);
  }
  return [...counts.entries()]
    .toSorted(([a, x], [b, y]) => y - x || a.localeCompare(b))
    .map(([tone, count]) => ({ tone, label: LEGEND_LABEL[tone], count }));
};
