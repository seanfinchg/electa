import { describe, expect, it } from "vitest";

import {
  officePollsTitle,
  pollCount,
  pollsHref,
  raceHref,
  racePageTitle,
} from "@/app/polls/polls-view.ts";

describe("pollsHref", () => {
  it("links to the office's poll list", () => {
    expect(pollsHref("governor")).toBe("/polls/governor");
  });
});

describe("raceHref", () => {
  it("links to one race's polls", () => {
    expect(raceHref("senate", { slug: "OH-special" })).toBe("/polls/senate/OH-special");
  });
});

describe("officePollsTitle", () => {
  it("names the year and office", () => {
    expect(officePollsTitle("house")).toBe("2026 House polls");
  });
});

describe("racePageTitle", () => {
  it("names the office for statewide races only", () => {
    expect(racePageTitle("senate", { title: "Michigan" })).toBe("Michigan Senate polls");
    expect(racePageTitle("governor", { title: "Georgia" })).toBe("Georgia governor polls");
    expect(racePageTitle("house", { title: "Pennsylvania's 7th District" })).toBe(
      "Pennsylvania's 7th District polls",
    );
  });
});

describe("pollCount", () => {
  it("uses the singular for one poll", () => {
    expect(pollCount(1)).toBe("1 poll");
    expect(pollCount(12)).toBe("12 polls");
  });
});
