import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { readTokens } from "@/theme/contrast.ts";
import { OG_COLOR } from "@/theme/og-card.ts";

const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");

describe("OG_COLOR", () => {
  it("matches the light bg, ink, muted and accent tokens", () => {
    const light = readTokens(css, ":root");
    expect(OG_COLOR).toEqual({
      bg: light["bg"],
      ink: light["ink"],
      muted: light["muted"],
      accent: light["accent"],
    });
  });
});
