import { STATES } from "@/lib/geo/states.ts";
import { electoralVotes2020, HOUSE_SEATS_2020 } from "@/lib/schedule/apportionment.ts";

// How the 538 electors are allotted for 2028 (2020 Census apportionment, as the National
// Archives publishes it). Maine and Nebraska give two electors to the statewide winner and one
// to the winner of each congressional district; everywhere else the statewide winner takes all.

export const TOTAL_ELECTORS = 538;
export const ELECTORS_TO_WIN = Math.floor(TOTAL_ELECTORS / 2) + 1;

const DISTRICT_METHOD_STATES = new Set(["ME", "NE"]);

export type ElectorAllocation = {
  state: string;
  name: string;
  electors: number;
  method: { kind: "statewide" } | { kind: "district"; statewide: 2; districts: number };
};

export const electorAllocation = (): ElectorAllocation[] =>
  STATES.flatMap((state) => {
    const electors = electoralVotes2020(state.postal);
    if (electors === undefined) return [];
    const districts = HOUSE_SEATS_2020[state.postal];
    const method: ElectorAllocation["method"] =
      DISTRICT_METHOD_STATES.has(state.postal) && districts !== undefined
        ? { kind: "district", statewide: 2, districts }
        : { kind: "statewide" };
    return [{ state: state.postal, name: state.name, electors, method }];
  }).toSorted((a, b) => a.name.localeCompare(b.name));

// How a state awards its electors, in words.
export const methodText = (allocation: ElectorAllocation): string =>
  allocation.method.kind === "statewide"
    ? "All to the statewide winner"
    : `2 to the statewide winner, 1 to the winner of each of its ${allocation.method.districts} congressional districts`;
