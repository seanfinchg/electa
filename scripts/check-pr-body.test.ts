import { spawnSync } from "node:child_process";

import { describe, expect, it } from "vitest";

// Runs the CI check with the description in PR_BODY, as the workflow does.
const check = (body: string) => {
  const result = spawnSync(process.execPath, ["scripts/check-pr-body.ts"], {
    encoding: "utf8",
    env: { ...process.env, PR_BODY: body },
  });
  return { status: result.status, stderr: result.stderr };
};

describe("check-pr-body", { timeout: 30_000 }, () => {
  it("accepts headings, bullets, checklists, steps, tables and comments", () => {
    const body = [
      "## What",
      "<!-- guidance that doesn't count -->",
      "- Add the map",
      "- [x] Gates pass",
      "1. Open /map",
      "| a | b |",
      "![shot](https://example.com/a.png)",
    ].join("\n");
    expect(check(body)).toEqual({ status: 0, stderr: "" });
  });

  it("rejects an empty description, prose, and too many lines", () => {
    expect(check("<!-- only the template -->").stderr).toContain("empty");
    expect(check("## What\nThis is a paragraph.").stderr).toContain("Offending line");
    const long = Array.from({ length: 26 }, (_, i) => `- Item ${i}`).join("\n");
    expect(check(long).stderr).toContain("26 lines");
  });
});
