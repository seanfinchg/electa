import { describe, expect, it } from "vitest";

import { findProblems } from "./check-styles.ts";

const tsx = "src/components/x/Thing.tsx";
const problems = (line: string, path = tsx) =>
  findProblems(path, line).map((p) => p.split(": ")[1]);

describe("findProblems", () => {
  it("flags MUI styling escape hatches", () => {
    expect(problems("<Box sx={{ p: 2 }} />")).toEqual(["sx prop (use className)"]);
    expect(problems('<div style={{ color: "red" }} />')).toEqual([
      "inline style prop (use className)",
    ]);
    expect(problems("const Fancy = styled(Button)`x`;")).toEqual(["styled() (use className)"]);
    expect(problems('import styled from "@emotion/styled";')).toEqual([
      "emotion import (use className)",
    ]);
  });

  it("flags palette colours, arbitrary values and hex colours", () => {
    expect(problems('<p className="text-blue-600" />')).toEqual([
      "Tailwind palette colour (use a token)",
    ]);
    expect(problems('<p className="hover:bg-white" />')).toEqual([
      "Tailwind palette colour (use a token)",
    ]);
    expect(problems('<p className="p-[13px]" />')).toEqual([
      "Tailwind arbitrary value (use a token or scale)",
    ]);
    expect(problems('const c = "#c4302b";')).toEqual([
      "hex colour (define it in src/theme/tokens.css)",
    ]);
  });

  it("allows tokens, scale values, comments and the theme folder", () => {
    expect(problems('<p className="bg-surface text-muted fill-dem p-4 md:grid-cols-3" />')).toEqual(
      [],
    );
    expect(problems("// never use sx={{ }} or bg-blue-600 here")).toEqual([]);
    expect(problems('{ color: "#0f1216" }', "src/theme/Theme.tsx")).toEqual([]);
    expect(problems('<a href="#race-PA-07" />')).toEqual([]);
  });
});
