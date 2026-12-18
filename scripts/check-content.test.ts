import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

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

// Runs the pre-push mode the way lefthook does (git's push refs on stdin), in a throwaway
// one-commit repo so the scan doesn't grow with this repo's history.
const SCRIPT = fileURLToPath(new URL("check-content.ts", import.meta.url));
// Inside a git hook, GIT_DIR, GIT_INDEX_FILE and friends point at the real repo; without
// dropping them the scratch commit lands on the branch being committed or pushed.
const cleanEnv: NodeJS.ProcessEnv = { ...process.env };
for (const key of Object.keys(cleanEnv)) {
  if (key.startsWith("GIT_")) Reflect.deleteProperty(cleanEnv, key);
}
const scratchRepo = () => {
  const dir = mkdtempSync(join(tmpdir(), "electa-push-"));
  const git = (...args: string[]) =>
    spawnSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", ...args], {
      cwd: dir,
      env: cleanEnv,
      encoding: "utf8",
    }).stdout.trim();
  git("init", "-q");
  writeFileSync(join(dir, "a.txt"), "synthetic\n");
  git("add", "a.txt");
  git("commit", "-q", "-m", "Add a file");
  return { dir, head: git("rev-parse", "HEAD") };
};
const prePush = (dir: string, stdin: string) =>
  spawnSync(process.execPath, [SCRIPT, "push"], {
    cwd: dir,
    env: cleanEnv,
    input: stdin,
    encoding: "utf8",
  });

describe("check-content push", { timeout: 30_000 }, () => {
  const zero = "0".repeat(40);

  it("scans a brand-new branch instead of failing on the range", () => {
    const { dir, head } = scratchRepo();
    const result = prePush(dir, `refs/heads/x ${head} refs/heads/x ${zero}\n`);
    expect({ status: result.status, stderr: result.stderr }).toEqual({ status: 0, stderr: "" });
  });

  it("skips branch deletions", () => {
    const { dir } = scratchRepo();
    expect(prePush(dir, `(delete) ${zero} refs/heads/x ${"a".repeat(40)}\n`).status).toBe(0);
  });
});
