// Editor hook run before every shell command an agent wants to execute. Reads the hook
// JSON on stdin. Commands that publish (git commit/push/merge/tag, gh pr/issue/release/api)
// are run through the content policy. Refused outright:
//   - skipping git hooks (--no-verify), force-pushes, squash or rebase merges
//   - pushing straight to dev, stage or prod, or deleting them (work goes through PRs)
//   - `gh pr merge` without a PR number or merge method, or on a PR whose base isn't dev
//     (promotions into stage and prod are merged by Sean, by hand)
//   - deleting the repo or a release, changing visibility, or editing repo secrets
//   - while .remote-hold exists: anything that pushes or writes to GitHub
// Exit 2 blocks the command and shows the reason to the agent. Best effort: a command hidden
// in a wrapper (`bash -c`, `sudo`) isn't recognised; CI and branch rulesets still stop it.
// Adapted from KashmirLivingArchive's scripts/agent-guard.ts.
// Usage (from .claude/settings.json): node scripts/agent-guard.ts
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

// What may come before the tool name: a subshell bracket, VAR=value assignments, PowerShell's `&`.
const PREFIX = String.raw`^\s*\(?\s*(?:[A-Za-z_][A-Za-z0-9_]*=\S*\s+)*(?:&\s*)?`;
const GIT = String.raw`${PREFIX}git(?:\.exe)?(?:\s+-[Cc]\s+\S+|\s+--?[\w-]+(?:=\S+)?)*\s+`;
const GH = String.raw`${PREFIX}gh(?:\.exe)?(?:\s+(?:-R|--repo)(?:\s+|=)\S+)*\s+`;
const PUBLISHING = new RegExp(
  `${GIT}(?:commit|push|tag|notes|merge|revert|cherry-pick|am)\\b|${GH}(?:pr\\s+(?:create|edit|merge|comment|review|close|reopen)|issue\\s+(?:create|edit|comment|close|reopen)|release|api|gist)\\b`,
  "i",
);
const SKIPS_HOOKS = /\s--no-verify\b/;
// The other ways to skip hooks: `git commit -n` (short for --no-verify, also bundled as -nm)
// pointing core.hooksPath somewhere else for one command, and lefthook's own off switches
// (LEFTHOOK=0, LEFTHOOK_EXCLUDE=...; CI sets them in the workflow, never in an agent command).
const SKIPS_HOOKS_OTHERWISE = new RegExp(
  `${GIT}commit\\b.*\\s-[a-zA-Z]*n[a-zA-Z]*\\b|${PREFIX}git(?:\\.exe)?\\s(?:.*\\s)?-c\\s+core\\.hooksPath\\b|\\bLEFTHOOK(?:_EXCLUDE)?\\s*=`,
  "i",
);
// A force-push rewrites shared history: --force, --force-with-lease, -f, --mirror or a +refspec.
const FORCE_PUSH = new RegExp(
  `${GIT}push\\b.*(?:\\s--force(?:-with-lease|-if-includes)?\\b|\\s-[a-zA-Z]*f[a-zA-Z]*\\b|\\s--mirror\\b|\\s\\+\\S)`,
  "i",
);
const PROTECTED = "(?:dev|stage|prod)";
// `git push origin dev`, `git push origin HEAD:stage`, `git push origin :prod`, `--delete prod`.
const PUSH_PROTECTED = new RegExp(
  `${GIT}push\\b.*\\s(?:[^\\s:]*:)?(?:refs/heads/)?${PROTECTED}(?=\\s|$)`,
  "i",
);
const SQUASH_MERGE = new RegExp(`${GIT}merge\\b.*\\s--squash\\b`, "i");
const GH_PR_MERGE = new RegExp(`${GH}pr\\s+merge\\b(.*)$`, "i");
const PR_NUMBER = /(?:^|\s)#?(\d+)(?=\s|$)|https:\/\/\S+\/pull\/(\d+)(?=\s|$)/;
const REPO_DANGER = new RegExp(
  `${GH}(?:repo\\s+(?:delete|archive|rename)|repo\\s+edit\\b.*--visibility|release\\s+delete|secret\\s+(?:set|delete)|variable\\s+(?:set|delete)|ruleset\\s+delete)\\b|${GH}api\\b.*(?:-X|--method)\\s*(?:DELETE|PUT|PATCH)\\b.*(?:rulesets|branches/\\S+/protection|/repos/[^/\\s]+/[^/\\s]+(?:\\s|$))`,
  "i",
);

// Quoted text with spaces is a message (commit subject, PR body), not arguments: drop it so a
// message mentioning "--force" or "; git push -f" isn't read as a command. A quoted single
// token ("+main") keeps its content, so quoting can't hide a flag or refspec.
const withoutMessages = (command: string) =>
  command.replace(/"((?:[^"\\]|\\.)*)"|'([^']*)'/g, (_match, double?: string, single?: string) => {
    const text = double ?? single ?? "";
    return /\s/.test(text) ? '""' : text;
  });

// The base branch of a PR. Tests set ELECTA_GUARD_PR_BASE instead of calling GitHub.
const prBase = (pr: string): string => {
  const fake = process.env["ELECTA_GUARD_PR_BASE"];
  if (fake !== undefined) return fake;
  const result = spawnSync(
    "gh",
    ["pr", "view", pr, "--json", "baseRefName", "-q", ".baseRefName"],
    {
      encoding: "utf8",
      timeout: 20_000,
    },
  );
  return result.status === 0 ? result.stdout.trim() : "";
};

const mergeRefusal = (args: string): string | undefined => {
  if (/\s(?:--squash|--rebase|-s|-r)\b/.test(args)) {
    return "Blocked: merge commits only. Use `gh pr merge <n> --merge`.";
  }
  const number = PR_NUMBER.exec(args);
  const pr = number?.[1] ?? number?.[2];
  if (pr === undefined) {
    return "Blocked: pass the PR number (`gh pr merge <n> --merge`); without it gh picks the branch's PR.";
  }
  // Turning auto-merge off picks no merge method.
  if (/\s--disable-auto\b/.test(args)) return undefined;
  if (!/\s(?:--merge|-m)\b/.test(args)) {
    return "Blocked: say how to merge. Use `gh pr merge <n> --merge` (add --auto for auto-merge).";
  }
  const base = prBase(pr);
  if (base !== "dev") {
    return `Blocked: PR #${pr} targets "${base || "unknown"}". Agents merge only into dev; promotions into stage and prod are merged by Sean.`;
  }
  return undefined;
};

// While .remote-hold exists nothing leaves the machine (docs/DECISIONS.md D-5).
const REMOTE = new RegExp(
  `${GIT}push\\b|${GH}(?:pr\\s+(?:create|merge|comment|review|edit|close|reopen)|repo\\s+(?:create|fork)|issue\\s+(?:create|edit|comment|close)|release|gist|api\\b.*(?:-X|--method)\\s*(?:POST|PUT|PATCH|DELETE))\\b`,
  "i",
);
const remoteHeld = () =>
  (process.env["ELECTA_GUARD_REMOTE_HOLD"] ?? (existsSync(".remote-hold") ? "1" : "0")) === "1";

// Returns why a single command is refused, or undefined when it may run.
const refusal = (part: string): string | undefined => {
  if (remoteHeld() && REMOTE.test(part)) {
    return "Blocked: remote hold. Nothing is pushed, created or opened on GitHub while .remote-hold exists; Sean lifts it.";
  }
  if (SKIPS_HOOKS_OTHERWISE.test(part)) {
    return "Blocked: that skips the git hooks (`commit -n` or core.hooksPath). Fix the cause instead.";
  }
  if (FORCE_PUSH.test(part)) {
    return "Blocked: force-pushing is not allowed. Push new commits instead, or ask Sean to do it by hand.";
  }
  if (PUSH_PROTECTED.test(part)) {
    return "Blocked: dev, stage and prod only change through PRs. Push your work branch (`git push -u origin HEAD`) and open a PR.";
  }
  if (SQUASH_MERGE.test(part)) return "Blocked: never squash. Merge with a merge commit.";
  if (REPO_DANGER.test(part)) {
    return "Blocked: repo settings, secrets, rulesets and releases are Sean's to change. Add it to docs/handoff/ATTENTION.md instead.";
  }
  const merge = GH_PR_MERGE.exec(part);
  return merge === null ? undefined : mergeRefusal(merge[1] ?? "");
};

const block = (reason: string) => {
  process.stderr.write(`${reason}\n`);
  process.exit(2);
};

let command = "";
try {
  const input: unknown = JSON.parse(readFileSync(0, "utf8"));
  if (typeof input === "object" && input !== null && "tool_input" in input) {
    const toolInput = input.tool_input;
    if (typeof toolInput === "object" && toolInput !== null && "command" in toolInput) {
      command = typeof toolInput.command === "string" ? toolInput.command : "";
    }
  }
} catch {
  process.exit(0);
}

// A lone & (background job in sh, call operator in PowerShell) also starts a new command.
const parts = withoutMessages(command).split(/&&|\|\||;|\||&|\r?\n/);
for (const part of parts) {
  const reason = refusal(part);
  if (reason !== undefined) block(reason);
}
if (!parts.some((part) => PUBLISHING.test(part))) process.exit(0);

if (SKIPS_HOOKS.test(command)) {
  block(
    "Blocked: --no-verify skips the git hooks. CI runs the same checks; fix the cause instead.",
  );
}

const result = spawnSync(process.execPath, ["scripts/check-content.ts", "text"], {
  input: command,
  encoding: "utf8",
});
if (result.status !== 0) {
  block(
    `${result.stderr.trim()}\nBlocked before running: this command would publish text the content policy rejects. Rewrite it.`,
  );
}
