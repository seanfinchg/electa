// Editor hook run when an agent session starts. Prints a short orientation that the editor
// adds to the session's context: the branch, whether an autopilot run is in progress (and
// where it stopped), how many items are waiting on Sean, and the next ready roadmap items.
// Also creates the gitignored personal notes file (.local/memory.md) if it is missing.
// Usage (from .claude/settings.json): node scripts/agent-session.ts
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const LOCAL_NOTES = ".local/memory.md";
const AUTOPILOT = ".local/autopilot.json";
const ATTENTION = "docs/handoff/ATTENTION.md";
const ROADMAP = "docs/ROADMAP.md";

if (!existsSync(LOCAL_NOTES)) {
  mkdirSync(".local", { recursive: true });
  writeFileSync(LOCAL_NOTES, "# Local memory (gitignored)\n\nPersonal notes and machine quirks.\n");
}

const git = (args: string[]) => spawnSync("git", args, { encoding: "utf8" }).stdout.trim();
const read = (file: string) => (existsSync(file) ? readFileSync(file, "utf8") : "");

const out: string[] = [`Branch: ${git(["branch", "--show-current"]) || "(detached)"}.`];

const autopilot = read(AUTOPILOT);
if (autopilot !== "") {
  out.push(
    `An autopilot run state exists (${AUTOPILOT}). If Sean didn't start a new interactive task, resume it with /electa-autopilot resume:\n${autopilot.slice(0, 600)}`,
  );
}

// Open items are "- [ ] A-<n> ..." lines.
const waiting = read(ATTENTION)
  .split(/\r?\n/)
  .filter((line) => /^- \[ \] A-\d+/.test(line));
if (waiting.length > 0) {
  out.push(
    `Waiting on Sean (${ATTENTION}): ${waiting.length} open item(s). Don't redo them; don't re-ask settled ones (docs/DECISIONS.md).`,
  );
}

// Roadmap rows: "| E-<n> | <status> | <priority> | <title> |".
const ready = read(ROADMAP)
  .split(/\r?\n/)
  .filter((line) => /^\|\s*E-\d+\s*\|\s*ready\s*\|/.test(line))
  .slice(0, 3)
  .map(
    (line) =>
      `  ${line
        .split("|")
        .map((cell) => cell.trim())
        .filter(Boolean)
        .join(" · ")}`,
  );
if (ready.length > 0) out.push(`Next ready roadmap items:\n${ready.join("\n")}`);

out.push("Start with /electa-start (interactive) or /electa-autopilot (unattended).");
process.stdout.write(`${out.join("\n\n")}\n`);
