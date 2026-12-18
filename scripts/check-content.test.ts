import { spawnSync } from "node:child_process";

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

// Runs the pre-push mode the way lefthook does: git's push refs on stdin.
const prePush = (stdin: string) =>
  spawnSync(process.execPath, ["scripts/check-content.ts", "push"], {
    input: stdin,
    encoding: "utf8",
  });

describe("check-content push", () => {
  it("scans a brand-new branch instead of failing on the range", () => {
    const head = spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).stdout.trim();
    const zero = "0".repeat(40);
    const result = prePush(`refs/heads/x ${head} refs/heads/x ${zero}\n`);
    expect({ status: result.status, stderr: result.stderr }).toEqual({ status: 0, stderr: "" });
    // It scans every commit not on a remote, one git call per file: slow on Windows.
  }, 120_000);

  it("skips branch deletions", () => {
    const zero = "0".repeat(40);
    expect(prePush(`(delete) ${zero} refs/heads/x ${"a".repeat(40)}\n`).status).toBe(0);
  });
});
