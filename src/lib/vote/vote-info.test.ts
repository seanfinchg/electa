import { describe, expect, it } from "vitest";

import { STATES } from "@/lib/geo/states.ts";
import {
  linkCheckFor,
  StateLinksFileSchema,
  stateFromSlug,
  stateLinks,
  stateUrls,
  voteStates,
  voteTopics,
} from "@/lib/vote/vote-info.ts";
import linkCheckRecord from "@/lib/vote/link-check.json" with { type: "json" };

describe("stateLinks", () => {
  it("has an entry for each of the 50 states and DC", () => {
    expect(STATES.filter((state) => stateLinks(state.postal) === undefined)).toEqual([]);
  });

  it("gives every entry an https office link", () => {
    const bad = STATES.filter(
      (state) => !stateLinks(state.postal)?.officeUrl.startsWith("https://"),
    );
    expect(bad).toEqual([]);
  });

  it("has a recorded link check for every URL of all 51 entries", () => {
    const recorded = new Set(linkCheckRecord.results.map((result) => result.url));
    const missing = STATES.flatMap((state) => {
      const links = stateLinks(state.postal);
      return links === undefined
        ? [state.postal]
        : stateUrls(links).filter((url) => !recorded.has(url));
    });
    expect(missing).toEqual([]);
  });

  it("returns nothing for an unknown or inherited key", () => {
    expect(stateLinks("ZZ")).toBeUndefined();
    expect(stateLinks("constructor")).toBeUndefined();
  });
});

describe("StateLinksFileSchema", () => {
  const entry = { officeUrl: "https://example.gov/", deadlines: [] };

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
      deadlines: [],
    });
    const register = topics.find((topic) => topic.id === "register");
    expect(register?.links[0]?.url).toBe("https://register.example.gov/");
    expect(topics.find((topic) => topic.id === "office")?.links[0]?.url).toBe(
      "https://sos.example.gov/",
    );
  });

  it("falls back to the state office, labelled as its main page, when a link is missing", () => {
    const topics = voteTopics(state, {
      officeUrl: "https://sos.example.gov/",
      deadlines: [],
    });
    const check = topics.find((topic) => topic.id === "check")?.links[0];
    expect(check?.url).toBe("https://sos.example.gov/");
    expect(check?.label).toBe("Georgia election office (main page)");
    expect(check?.note).toContain("main page");
  });

  it("adds no fallback note when the state has its own link", () => {
    const topics = voteTopics(state, {
      officeUrl: "https://sos.example.gov/",
      registerUrl: "https://register.example.gov/",
      deadlines: [],
    });
    expect(topics.find((topic) => topic.id === "register")?.links[0]?.note).toBeUndefined();
  });
});

describe("linkCheckFor", () => {
  const links = {
    officeUrl: "https://sos.example.gov/",
    registerUrl: "https://register.example.gov/",
    checkRegistrationUrl: "https://lookup.example.gov/",
    deadlines: [],
  };

  it("confirms only links the recorded check reached with a 2xx answer", () => {
    const check = linkCheckFor(links, {
      checkedOn: "2026-11-04",
      results: [
        { url: "https://sos.example.gov/", status: 200, error: null },
        { url: "https://register.example.gov/", status: 403, error: null },
      ],
    });
    expect(check.checkedOn).toBe("2026-11-04");
    expect([...check.unconfirmed]).toEqual([
      "https://register.example.gov/",
      "https://lookup.example.gov/",
    ]);
  });

  it("counts a network failure as unconfirmed", () => {
    const check = linkCheckFor(links, {
      checkedOn: "2026-11-04",
      results: [{ url: "https://sos.example.gov/", status: null, error: "fetch failed" }],
    });
    expect(check.unconfirmed.has("https://sos.example.gov/")).toBe(true);
  });
});
