import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

// Runs the commit-msg hook on a message file, the way lefthook does.
const dir = mkdtempSync(join(tmpdir(), "electa-msg-"));
const check = (message: string) => {
  const file = join(dir, "COMMIT_EDITMSG");
  writeFileSync(file, message);
  const result = spawnSync(process.execPath, ["scripts/check-commit-msg.ts", file], {
    encoding: "utf8",
  });
  return { status: result.status, stderr: result.stderr };
};

describe("check-commit-msg", { timeout: 30_000 }, () => {
  it("accepts a subject alone, or with bullets and trailers", () => {
    for (const message of [
      "Add the House map\n",
      "Add the House map\n\n- Districts from us-atlas\n- Hatched while uncalled\n",
      "Fix the footer link\n\n- Point it at /sources\n\nRefs: E-12\nFixes #3\n",
      "Add the map\n\n- One bullet\n# Please enter the commit message\n",
      "Merge branch 'feat/x' into dev\n\nAny body git writes\n",
    ]) {
      expect({ message, status: check(message).status }).toEqual({ message, status: 0 });
    }
  });

  it("rejects long or period-ended subjects and a missing blank line", () => {
    expect(check(`${"x".repeat(73)}\n`).stderr).toContain("73 characters");
    expect(check("Add the map.\n").stderr).toContain("period");
    expect(check("Add the map\n- bullet\n").stderr).toContain("blank line");
    expect(check("\n").stderr).toContain("empty");
  });

  it("rejects paragraphs, too many bullets and long lines", () => {
    expect(check("Add the map\n\nThis explains it in prose.\n").stderr).toContain("bullets");
    const nine = Array.from({ length: 9 }, (_, i) => `- Bullet ${i}`).join("\n");
    expect(check(`Add the map\n\n${nine}\n`).stderr).toContain("9 bullets");
    expect(check(`Add the map\n\n- ${"y".repeat(100)}\n`).stderr).toContain("under 100");
  });

  it("ignores everything below git's scissors line", () => {
    const verbose =
      "Add the map\n# ------------------------ >8 ------------------------\ndiff text\n";
    expect(check(verbose).status).toBe(0);
  });
});
