import { describe, expect, it } from "vitest";

import { attributionProblem, scanText } from "./check-content.ts";

describe("attributionProblem", () => {
  it("flags co-author trailers, footers, links and the robot emoji", () => {
    for (const line of [
      "Co-Authored-By: Claude <noreply@anthropic.com>",
      "co-authored-by: GitHub Copilot <x@y>",
      "Generated with [Claude Code](https://claude.com/claude-code)",
      "written by ChatGPT",
      "\u{1F916} shipped",
    ]) {
      expect({ line, why: attributionProblem(line) }).toEqual({ line, why: "AI attribution" });
    }
  });

  it("allows plain mentions", () => {
    for (const line of [
      "Update CLAUDE.md with the data-source rules",
      "Co-authored-by: Sean Finch <seanfinchg@gmail.com>",
      "News card for a headline about OpenAI lobbying",
      "Add .claude/skills/electa-gate",
    ]) {
      expect({ line, why: attributionProblem(line) }).toEqual({ line, why: undefined });
    }
  });
});

describe("scanText", () => {
  it("reports the line number without echoing the text", () => {
    expect(scanText("commit message", "Add maps\n\nCo-Authored-By: Claude <a@b>")).toEqual([
      "commit message, line 3: AI attribution",
    ]);
  });
});
