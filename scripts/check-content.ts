// Content policy: commits, PRs and files credit Sean only. Blocks AI co-author trailers,
// "generated with <tool>" footers, tool session links, the assistant's noreply address and
// the robot emoji, in commit messages, commit identities, PR text and added file lines.
// Plain mentions stay allowed (CLAUDE.md, ".claude/", an AI-related news headline), so the
// rule targets attribution, not the words themselves. Secrets are gitleaks' job.
// Modelled on seanfinch.com's scripts/check-content.mjs.
//
//   node scripts/check-content.ts staged          pre-commit: added lines in staged files
//   node scripts/check-content.ts msg <file>      commit-msg hook
//   node scripts/check-content.ts push            pre-push: git's push refs on stdin
//   node scripts/check-content.ts range <a..b>    CI: every commit in a range
//   node scripts/check-content.ts text            text on stdin (PR title and body, commands)
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

// Files that legitimately contain the patterns this script looks for.
const SELF = new Set(["scripts/check-content.ts", "scripts/check-content.test.ts"]);
const SKIP = /(^|\/)(pnpm-lock\.yaml|node_modules\/)|\.(png|jpe?g|webp|gif|ico|pdf|woff2?|ttf)$/i;

const AI = "claude|anthropic|copilot|chatgpt|openai|gemini|cursor|codeium|windsurf|devin";
const AI_NAME = new RegExp(`\\b(${AI})\\b`, "i");
const ATTRIBUTION: readonly RegExp[] = [
  new RegExp(`^\\s*co-authored-by:.*\\b(${AI})\\b`, "i"),
  new RegExp(
    `\\b(generated|written|made|created|authored|built)\\s+(with|by|using|in)\\s+\\[?(${AI})\\b`,
    "i",
  ),
  /\bnoreply@anthropic\.com\b/i,
  /claude\.(com|ai)\/(claude-)?code/i,
  /\u{1F916}/u,
];

// Returns "AI attribution" if a line credits an AI tool, or undefined.
export const attributionProblem = (line: string): string | undefined =>
  ATTRIBUTION.some((pattern) => pattern.test(line)) ? "AI attribution" : undefined;

// Every problem found, as "<where>, line <n>: <why>". The offending text is not echoed.
export const scanText = (where: string, text: string): string[] =>
  text.split(/\r?\n/).flatMap((line, index) => {
    const why = attributionProblem(line);
    return why === undefined ? [] : [`${where}, line ${index + 1}: ${why}`];
  });

const git = (args: readonly string[], allowFailure = false): string => {
  const result = spawnSync("git", args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  if (result.status !== 0 && !allowFailure) {
    process.stderr.write(result.stderr);
    process.exit(2);
  }
  return result.status === 0 ? result.stdout : "";
};
const lines = (text: string) => text.split(/\r?\n/).filter((line) => line !== "");
const addedLines = (diff: string) =>
  lines(diff)
    .filter((line) => line.startsWith("+") && !line.startsWith("+++"))
    .map((line) => line.slice(1))
    .join("\n");

const scanFiles = (where: string, files: readonly string[], diffOf: (path: string) => string) =>
  files
    .filter((path) => !SELF.has(path) && !SKIP.test(path))
    .flatMap((path) => scanText(`${where} ${path}`, addedLines(diffOf(path))));

const scanCommit = (sha: string): string[] => {
  const short = sha.slice(0, 7);
  const identity = git(["log", "-1", "--format=%an <%ae>%n%cn <%ce>", sha]);
  const files = lines(
    git([
      "diff-tree",
      "--no-commit-id",
      "--name-only",
      "--diff-filter=ACMR",
      "-r",
      "--root",
      "-m",
      "--first-parent",
      sha,
    ]),
  );
  return [
    ...scanText(`commit ${short} message`, git(["log", "-1", "--format=%B", sha])),
    ...(AI_NAME.test(identity) ? [`commit ${short} author/committer: AI identity`] : []),
    ...scanFiles(`commit ${short}`, files, (path) =>
      git(["show", "--format=", "--no-color", "-U0", "-m", "--first-parent", sha, "--", path]),
    ),
  ];
};

// Each revision argument is passed to git separately ("<sha>", "--not", "--remotes").
const scanRange = (...revisions: readonly string[]) =>
  lines(git(["rev-list", "--no-merges", ...revisions])).flatMap(scanCommit);

const usage = (): never => {
  process.stderr.write("usage: check-content.ts staged|msg <file>|push|range <a..b>|text\n");
  process.exit(2);
};

const ZERO = /^0+$/;
const run = (mode: string | undefined, args: readonly string[]): string[] => {
  switch (mode) {
    case "staged":
      return scanFiles(
        "staged",
        lines(git(["diff", "--cached", "--name-only", "--diff-filter=ACMR"])),
        (path) => git(["diff", "--cached", "--no-color", "-U0", "--", path]),
      );
    case "msg":
      return scanText("commit message", readFileSync(args[0] ?? "", "utf8"));
    case "text":
      return scanText("text", readFileSync(0, "utf8"));
    case "range":
      return scanRange(args[0] ?? "HEAD^!");
    case "push":
      // Each stdin line: <local ref> <local sha> <remote ref> <remote sha>.
      return lines(readFileSync(0, "utf8")).flatMap((line) => {
        const [, local = "", , remote = ""] = line.split(" ");
        if (ZERO.test(local)) return [];
        return ZERO.test(remote)
          ? scanRange(local, "--not", "--remotes")
          : scanRange(`${remote}..${local}`);
      });
    case undefined:
    default:
      return usage();
  }
};

if (import.meta.main) {
  const [mode, ...args] = process.argv.slice(2);
  const problems = run(mode, args);
  if (problems.length > 0) {
    process.stderr.write(
      `Content policy: ${problems.length} problem(s). Commits and PRs credit Sean only.\n  ${problems.join("\n  ")}\n`,
    );
    process.exit(1);
  }
}
