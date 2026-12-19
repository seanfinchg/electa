import { describe, expect, it } from "vitest";

import { CIVIC_DUTY, relatedToolsFor } from "@/lib/vote/civicduty.ts";

describe("relatedToolsFor", () => {
  it("links CivicDuty on Georgia's page", () => {
    expect(relatedToolsFor("GA")).toEqual([CIVIC_DUTY]);
  });

  it("links nothing for a state no related tool covers", () => {
    expect(relatedToolsFor("PA")).toEqual([]);
  });
});
