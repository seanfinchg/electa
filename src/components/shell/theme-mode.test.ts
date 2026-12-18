import { describe, expect, it } from "vitest";

import { nextMode } from "@/components/shell/theme-mode.ts";

describe("nextMode", () => {
  it("cycles system, light, dark and back", () => {
    expect(nextMode("system")).toBe("light");
    expect(nextMode("light")).toBe("dark");
    expect(nextMode("dark")).toBe("system");
  });
});
