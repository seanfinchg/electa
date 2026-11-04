import type { Race } from "@/lib/races/types.ts";

export type RaceSummary = { race: string; status: string; leader: string; reporting: string };

const percent = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

// One table row's text. "Leading" is only who has the most votes counted so far; it is never
// worded as a projection.
export const raceSummary = (race: Race): RaceSummary => {
  const name = race.key.special ? `${race.name} (special)` : race.name;
  const reporting =
    race.percentReporting === undefined
      ? "Not reported"
      : `${percent.format(race.percentReporting)}%`;
  const share = (value: number | undefined) =>
    value === undefined ? "" : `, ${percent.format(value)}%`;

  const { status } = race;
  if (status.kind === "called") {
    {
      const { winner, caller } = status.call;
      return {
        race: name,
        status: `Called by ${caller}`,
        leader: `${winner.name} (${winner.partyLabel})${share(winner.percent)}`,
        reporting,
      };
    }
  }
  if (status.kind === "runoff") {
    return {
      race: name,
      status: `Runoff, per ${status.caller}`,
      leader: status.between
        .map((candidate) => `${candidate.name} (${candidate.partyLabel})`)
        .join(" vs "),
      reporting,
    };
  }
  {
    const [first] = race.candidates;
    const counted = first?.votes !== undefined && first.votes > 0;
    return {
      race: name,
      status: "Not yet called",
      leader:
        counted && first !== undefined
          ? `${first.name} (${first.partyLabel}) leads${share(first.percent)}`
          : "No votes counted yet",
      reporting,
    };
  }
};
