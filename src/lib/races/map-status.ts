import type { ShapeStyle, Tone } from "@/lib/map/style.ts";
import type { Office, Party, Race } from "@/lib/races/types.ts";

// Turns the races in one state (for one office) into how that state is painted and announced.
// Rules, in order:
//   no race this cycle            → no-race tone
//   any race not yet decided      → uncalled tone, hatched
//   all called for the same party → that party's tone
//   called for different parties  → uncalled tone, hatched, labelled as split
// The label always lists every race with its caller, so the colour never carries meaning alone.

const PARTY_TONE: Readonly<Record<Party, Tone>> = {
  democratic: "dem",
  republican: "rep",
  independent: "ind",
  other: "ind",
};

const OFFICE_NAME: Readonly<Record<Office, string>> = {
  senate: "Senate",
  governor: "Governor",
  house: "House",
};

const describeRace = (race: Race): string => {
  const kind = race.key.special
    ? `${OFFICE_NAME[race.key.office]} special`
    : OFFICE_NAME[race.key.office];
  const { status } = race;
  if (status.kind === "called") {
    const { winner, caller } = status.call;
    return `${kind}: ${winner.name} (${winner.partyLabel}) won, called by ${caller}`;
  }
  if (status.kind === "runoff") return `${kind}: headed to a runoff, per ${status.caller}`;
  return `${kind}: not yet called`;
};

export const stateMapStyle = (stateName: string, races: readonly Race[]): ShapeStyle => {
  if (races.length === 0) return { tone: "no-race", label: `${stateName}: no race this year` };
  const label = `${stateName}. ${races.map(describeRace).join(". ")}`;
  const winners = races.map((race) =>
    race.status.kind === "called" ? race.status.call.winner.party : undefined,
  );
  if (winners.some((party) => party === undefined))
    return { tone: "uncalled", label, pattern: "hatch" };
  const tones = new Set(winners.map((party) => PARTY_TONE[party ?? "other"]));
  const [only] = tones;
  if (tones.size === 1 && only !== undefined) return { tone: only, label };
  return { tone: "uncalled", label: `${label}. Split result`, pattern: "hatch" };
};

export type CallTally = {
  called: Readonly<Record<Party, number>>;
  notCalled: number;
  runoff: number;
};

// Counts races (not seats held over): what the map legend shows.
export const tallyCalls = (races: readonly Race[]): CallTally => {
  const called: Record<Party, number> = { democratic: 0, republican: 0, independent: 0, other: 0 };
  let notCalled = 0;
  let runoff = 0;
  for (const race of races) {
    if (race.status.kind === "called") called[race.status.call.winner.party] += 1;
    else if (race.status.kind === "runoff") runoff += 1;
    else notCalled += 1;
  }
  return { called, notCalled, runoff };
};
