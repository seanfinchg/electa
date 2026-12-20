import { describe, expect, it } from "vitest";

import {
  filterPolls,
  isPopulationChoice,
  pollsterOptions,
  populationOptions,
} from "@/components/polls/poll-filter.ts";
import type { Poll, PollPopulation } from "@/lib/polls/types.ts";

const poll = (id: string, pollster: string, population?: PollPopulation): Poll => ({
  id,
  election: "2026-general",
  raceId: "2026-general-senate-MI",
  race: { office: "senate", state: "MI", special: false },
  pollster,
  sponsors: [],
  startDate: "2026-10-01",
  endDate: "2026-10-02",
  ...(population === undefined ? {} : { population }),
  internal: false,
  answers: [{ choice: "A", percent: 50 }],
});

const POLLS = [
  poll("1", "Zeta Research", "rv"),
  poll("2", "Alpha Polling", "lv"),
  poll("3", "Alpha Polling", "rv"),
  poll("4", "Mid Survey"),
];

describe("populationOptions", () => {
  it("lists only populations in use, likely voters first, with counts", () => {
    expect(populationOptions(POLLS)).toEqual([
      { value: "lv", label: "Likely voters (LV)", count: 1 },
      { value: "rv", label: "Registered voters (RV)", count: 2 },
      { value: "none", label: "Not given", count: 1 },
    ]);
  });
});

describe("pollsterOptions", () => {
  it("lists pollsters alphabetically with how many polls each ran", () => {
    expect(pollsterOptions(POLLS)).toEqual([
      { value: "Alpha Polling", label: "Alpha Polling", count: 2 },
      { value: "Mid Survey", label: "Mid Survey", count: 1 },
      { value: "Zeta Research", label: "Zeta Research", count: 1 },
    ]);
  });
});

describe("filterPolls", () => {
  it("keeps every poll with no filter", () => {
    expect(filterPolls(POLLS, {})).toHaveLength(4);
  });

  it("narrows by population, including polls that don't give one", () => {
    expect(filterPolls(POLLS, { population: "rv" }).map((p) => p.id)).toEqual(["1", "3"]);
    expect(filterPolls(POLLS, { population: "none" }).map((p) => p.id)).toEqual(["4"]);
  });

  it("combines population and pollster", () => {
    const shown = filterPolls(POLLS, { population: "rv", pollster: "Alpha Polling" });
    expect(shown.map((p) => p.id)).toEqual(["3"]);
  });
});

describe("isPopulationChoice", () => {
  it("accepts known populations and rejects anything else", () => {
    expect(isPopulationChoice("lv")).toBe(true);
    expect(isPopulationChoice("none")).toBe(true);
    expect(isPopulationChoice("all")).toBe(false);
  });
});
