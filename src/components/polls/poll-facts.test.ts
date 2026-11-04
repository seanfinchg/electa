import { describe, expect, it } from "vitest";

import { pollFacts } from "@/components/polls/poll-facts.ts";
import type { Poll } from "@/lib/polls/types.ts";

const poll = (overrides: Partial<Poll>): Poll => ({
  id: "p1",
  election: "2026-general",
  raceId: "2026-general-senate-MI",
  race: { office: "senate", state: "MI", special: false },
  pollster: "Pollster A",
  sponsors: [],
  startDate: "2026-10-24",
  endDate: "2026-10-28",
  sampleSize: 505,
  population: "lv",
  internal: false,
  answers: [{ choice: "Candidate A", percent: 50 }],
  ...overrides,
});

describe("pollFacts", () => {
  it("always gives fieldwork dates and the sample", () => {
    expect(pollFacts(poll({}))).toEqual([
      { term: "Fieldwork", value: "Oct 24 – 28, 2026" },
      { term: "Sample", value: "505 LV (likely voters)" },
    ]);
  });

  it("says when the sample isn't given", () => {
    const { sampleSize: _size, population: _population, ...rest } = poll({});
    const facts = pollFacts(rest);
    expect(facts).toContainEqual({ term: "Sample", value: "Not given" });
  });

  it("adds the margin of error, sponsors, partisan flag and internal flag when present", () => {
    const facts = pollFacts(
      poll({
        marginOfError: 4.4,
        sponsors: ["Station A", "Paper B"],
        partisan: { party: "democratic", label: "DEM" },
        internal: true,
      }),
    );
    expect(facts.map((fact) => fact.term)).toEqual([
      "Fieldwork",
      "Sample",
      "Margin of error",
      "Sponsor",
      "Partisan sponsor",
      "Type",
    ]);
    expect(facts).toContainEqual({ term: "Sponsor", value: "Station A, Paper B" });
    expect(facts).toContainEqual({ term: "Partisan sponsor", value: "Democratic" });
    expect(facts).toContainEqual({ term: "Margin of error", value: "±4.4" });
  });

  it("keeps an unknown partisan label as the source wrote it", () => {
    const facts = pollFacts(poll({ partisan: { party: "other", label: "LIB" } }));
    expect(facts).toContainEqual({ term: "Partisan sponsor", value: "LIB" });
  });
});
