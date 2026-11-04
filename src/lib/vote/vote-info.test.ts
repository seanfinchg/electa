import { describe, expect, it } from "vitest";

import { STATES } from "@/lib/geo/states.ts";
import {
  StateLinksFileSchema,
  stateFromSlug,
  stateLinks,
  voteStates,
  voteTopics,
} from "@/lib/vote/vote-info.ts";

describe("stateLinks", () => {
  it("has an entry for each of the 50 states and DC", () => {
    expect(STATES.filter((state) => stateLinks(state.postal) === undefined)).toEqual([]);
  });

  it("gives every entry an https office link and a verification date", () => {
    const bad = STATES.filter((state) => {
      const links = stateLinks(state.postal);
      return !(
        links?.officeUrl.startsWith("https://") && /^\d{4}-\d{2}-\d{2}$/.test(links.verifiedOn)
      );
    });
    expect(bad).toEqual([]);
  });

  it("returns nothing for an unknown or inherited key", () => {
    expect(stateLinks("ZZ")).toBeUndefined();
    expect(stateLinks("constructor")).toBeUndefined();
  });
});

describe("StateLinksFileSchema", () => {
  const entry = { officeUrl: "https://example.gov/", verifiedOn: "2026-11-04", deadlines: [] };

  it("rejects a deadline that doesn't name its source and date", () => {
    const deadline = { kind: "register", election: "General", text: "Oct 13" };
    expect(
      StateLinksFileSchema.safeParse({ states: { AL: { ...entry, deadlines: [deadline] } } })
        .success,
    ).toBe(false);
  });

  it("accepts a sourced deadline", () => {
    const deadline = {
      kind: "register",
      election: "General",
      text: "Received by Oct 13",
      sourceName: "State election office",
      sourceUrl: "https://example.gov/dates",
      asOf: "2026-11-04",
    };
    expect(
      StateLinksFileSchema.safeParse({ states: { AL: { ...entry, deadlines: [deadline] } } })
        .success,
    ).toBe(true);
  });

  it("rejects a non-https link", () => {
    expect(
      StateLinksFileSchema.safeParse({
        states: { AL: { ...entry, officeUrl: "http://example.gov/" } },
      }).success,
    ).toBe(false);
  });
});

describe("voteStates", () => {
  it("lists all 51 alphabetically by name", () => {
    const names = voteStates().map((state) => state.name);
    expect(names).toHaveLength(51);
    expect(names).toEqual(names.toSorted((a, b) => a.localeCompare(b)));
  });
});

describe("stateFromSlug", () => {
  it("accepts a postal code in any case", () => {
    expect(stateFromSlug("ga")?.name).toBe("Georgia");
    expect(stateFromSlug("nowhere")).toBeUndefined();
  });
});

describe("voteTopics", () => {
  const state = { fips: "13", postal: "GA", name: "Georgia" };

  it("uses the state's own registration link when it has one and always adds the office", () => {
    const topics = voteTopics(state, {
      officeUrl: "https://sos.example.gov/",
      registerUrl: "https://register.example.gov/",
      verifiedOn: "2026-11-04",
      deadlines: [],
    });
    const register = topics.find((topic) => topic.id === "register");
    expect(register?.links[0]?.url).toBe("https://register.example.gov/");
    expect(topics.find((topic) => topic.id === "office")?.links[0]?.url).toBe(
      "https://sos.example.gov/",
    );
  });

  it("falls back to the state office, not a guessed page, when a link is missing", () => {
    const topics = voteTopics(state, {
      officeUrl: "https://sos.example.gov/",
      verifiedOn: "2026-11-04",
      deadlines: [],
    });
    expect(topics.find((topic) => topic.id === "check")?.links[0]?.url).toBe(
      "https://sos.example.gov/",
    );
  });
});
