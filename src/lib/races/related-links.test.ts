import { describe, expect, it } from "vitest";

import { racePollsLink } from "@/lib/races/related-links.ts";
import type { RaceKey } from "@/lib/races/types.ts";

const georgia: RaceKey = { office: "senate", state: "GA", special: false };
const pa07: RaceKey = { office: "house", state: "PA", district: 7, special: false };

describe("racePollsLink", () => {
  it("links to the race's polls when the source has polls for it", () => {
    expect(racePollsLink(pa07, [georgia, pa07])).toEqual({
      href: "/polls/house/PA-07",
      label: "Polls for this race",
    });
  });

  it("links to the office's polls when the race has none", () => {
    expect(racePollsLink(georgia, [pa07])).toEqual({
      href: "/polls/senate",
      label: "All 2026 Senate polls",
    });
  });

  it("tells a special election apart from the regular one", () => {
    expect(racePollsLink({ ...georgia, special: true }, [georgia]).href).toBe("/polls/senate");
  });

  it("falls back to the office's polls when the poll source couldn't be read", () => {
    expect(racePollsLink(pa07, undefined)).toEqual({
      href: "/polls/house",
      label: "All 2026 House polls",
    });
  });
});
