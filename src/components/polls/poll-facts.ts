import {
  formatFieldDates,
  formatMarginOfError,
  formatSample,
  populationLong,
} from "@/lib/polls/format.ts";
import type { Poll, PollPartisan } from "@/lib/polls/types.ts";

export type PollFact = { term: string; value: string };

const PARTISAN_TEXT: Readonly<Record<PollPartisan["party"], string>> = {
  democratic: "Democratic",
  republican: "Republican",
  independent: "Independent",
  other: "",
};

const partisanText = (partisan: PollPartisan): string =>
  PARTISAN_TEXT[partisan.party] || partisan.label;

// The facts shown under each poll, in a fixed order. The margin of error appears only when the
// source gives one; sponsors and the partisan flag only when present.
export const pollFacts = (poll: Poll): PollFact[] => {
  const moe = formatMarginOfError(poll);
  return [
    { term: "Fieldwork", value: formatFieldDates(poll) },
    {
      term: "Sample",
      value:
        poll.population === undefined
          ? formatSample(poll)
          : `${formatSample(poll)} (${populationLong(poll.population)})`,
    },
    ...(moe === undefined ? [] : [{ term: "Margin of error", value: moe }]),
    ...(poll.sponsors.length === 0 ? [] : [{ term: "Sponsor", value: poll.sponsors.join(", ") }]),
    ...(poll.partisan === undefined
      ? []
      : [{ term: "Partisan sponsor", value: partisanText(poll.partisan) }]),
    ...(poll.internal ? [{ term: "Type", value: "Campaign internal poll" }] : []),
  ];
};
