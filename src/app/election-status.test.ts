import { describe, expect, it } from "vitest";

import { statusLabel } from "@/app/election-status.ts";
import { ELECTIONS } from "@/lib/elections.ts";

const general = ELECTIONS["2026-general"];

describe("statusLabel", () => {
  it("shows just the name before the clock is known", () => {
    expect(statusLabel(general, undefined)).toBe("2026 midterm elections");
  });

  it("names Election Day, tomorrow, and a countdown", () => {
    expect(statusLabel(general, 0)).toBe("Election Day: 2026 midterm elections");
    expect(statusLabel(general, 1)).toBe("2026 midterm elections: tomorrow");
    expect(statusLabel(general, 5)).toBe("2026 midterm elections: in 5 days");
  });

  it("points to results after the election", () => {
    expect(statusLabel(general, -2)).toBe("2026 midterm elections: results and calls");
  });
});
