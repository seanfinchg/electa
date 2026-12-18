import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { readTokens } from "@/theme/contrast.ts";
import { THEME_COLOR } from "@/theme/theme-color.ts";

const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");
const icon = readFileSync(new URL("../app/icon.svg", import.meta.url), "utf8");
const manifest = readFileSync(
  new URL("../../public/manifest.webmanifest", import.meta.url),
  "utf8",
);

describe("THEME_COLOR", () => {
  it("matches the page background token in both schemes", () => {
    expect(THEME_COLOR.light).toBe(readTokens(css, ":root")["bg"]);
    expect(THEME_COLOR.dark).toBe(readTokens(css, ".dark")["bg"]);
  });
});

describe("icon and manifest colours", () => {
  const light = readTokens(css, ":root");
  const dark = readTokens(css, ".dark");
  const fills = new Set([...icon.matchAll(/fill="(#[0-9a-f]{6})"/gi)].map((m) => m[1]));

  it("fill the icon with ink, bg and the dark accent tokens only", () => {
    expect(fills).toEqual(new Set([light["ink"], light["bg"], dark["accent"]]));
  });

  it("set the manifest background and theme colours to the light bg token", () => {
    expect(manifest).toContain(`"background_color": "${light["bg"]}"`);
    expect(manifest).toContain(`"theme_color": "${light["bg"]}"`);
  });
});
