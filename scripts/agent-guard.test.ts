import { spawnSync } from "node:child_process";

import { describe, expect, it } from "vitest";

// Runs the hook the way the editor does: hook JSON on stdin, exit 2 to block. The PR base is
// faked so the tests never call GitHub.
const guard = (command: string, prBase = "dev", remoteHold = "0") => {
  const result = spawnSync(process.execPath, ["scripts/agent-guard.ts"], {
    input: JSON.stringify({ tool_input: { command } }),
    encoding: "utf8",
    env: { ...process.env, ELECTA_GUARD_PR_BASE: prBase, ELECTA_GUARD_REMOTE_HOLD: remoteHold },
  });
  return { status: result.status, stderr: result.stderr };
};

const expectStatus = (commands: readonly string[], status: number, prBase = "dev") => {
  for (const command of commands) {
    // The command is in the compared object so a failure names it.
    expect({ command, status: guard(command, prBase).status }).toEqual({ command, status });
  }
};

// Each case spawns node; a dozen of them outrun the default 5 s timeout on Windows.
describe("agent-guard", { timeout: 60_000 }, () => {
  it("lets ordinary commands run", () => {
    expectStatus(["git status", "pnpm check", "git log --oneline -5", "ls src"], 0);
  });

  it("lets work-branch pushes and merge-commit PR merges into dev run", () => {
    expectStatus(
      [
        "git push -u origin HEAD",
        "git push --follow-tags origin feat/e-12-electoral-map",
        "git push --porcelain origin fix/e-3-footer",
        "git push origin feat+x",
        "git push origin feat/dev-tools",
        "gh pr merge 64 --auto --merge",
        "gh pr merge #64 -m --delete-branch",
        "gh pr merge https://github.com/o/r/pull/64 --merge",
        "gh pr merge 64 --disable-auto",
        'gh pr merge 64 --merge --subject "Drop the -r flag; no --squash"',
      ],
      0,
    );
  });

  it("doesn't read a quoted message as a command", () => {
    expect(guard('git commit -m "Explain why we never git push -f to prod"').status).toBe(0);
  });

  it("blocks skipping the git hooks", () => {
    expectStatus(
      [
        'git commit --no-verify -m "Add x"',
        'git commit -n -m "Add x"',
        "git commit -nm wip",
        "git commit -a -n",
        'git -c core.hooksPath=/dev/null commit -m "Add x"',
        "git -c core.hooksPath= push -u origin HEAD",
        'LEFTHOOK=0 git commit -m "Add x"',
        "LEFTHOOK_EXCLUDE=check git push -u origin HEAD",
        "export LEFTHOOK=0",
        "$env:LEFTHOOK = 0",
      ],
      2,
    );
  });

  it("allows -n where it doesn't skip hooks", () => {
    expectStatus(
      ["git log -n 5", "git push -n origin HEAD", 'git commit -m "Drop the -n flag"'],
      0,
    );
  });

  it("blocks every kind of force-push", () => {
    for (const command of [
      "git push --force origin feat/x",
      "git push --force-with-lease",
      "git push -f",
      "git push -uf origin HEAD",
      "git push origin +feat/x",
      'git push origin "+main"',
      "git push --mirror",
      "git -C ../electa push --force",
      "GIT_TRACE=1 git push --force",
      "(git push -f)",
      "pnpm check && git push -f",
      "pnpm check & git push -f",
    ]) {
      const { status, stderr } = guard(command);
      expect({ command, status }).toEqual({ command, status: 2 });
      expect(stderr).toContain("force-pushing");
    }
  });

  it("blocks pushing to or deleting dev, stage and prod", () => {
    expectStatus(
      [
        "git push origin dev",
        "git push origin HEAD:stage",
        "git push origin :prod",
        "git push origin --delete prod",
        "git push -u origin refs/heads/dev",
      ],
      2,
    );
  });

  it("blocks squash and rebase merges, locally and on GitHub", () => {
    expectStatus(
      [
        "git merge --squash feature",
        "gh pr merge 64 --squash",
        "gh pr merge 64 -s",
        "gh pr merge 64 --rebase",
        "gh -R o/r pr merge 64 --squash",
        "GH_TOKEN=x gh pr merge 64 --squash",
      ],
      2,
    );
  });

  it("blocks gh pr merge without --merge or without a PR number", () => {
    expect(guard("gh pr merge 64 --auto").stderr).toContain("say how to merge");
    for (const command of [
      "gh pr merge --auto --merge",
      "gh --repo o/r pr merge --merge",
      'gh pr merge --merge --subject "Ship 2 things"',
    ]) {
      const { status, stderr } = guard(command);
      expect({ command, status }).toEqual({ command, status: 2 });
      expect(stderr).toContain("PR number");
    }
  });

  it("blocks merging promotion PRs into stage or prod", () => {
    expectStatus(["gh pr merge 70 --auto --merge"], 2, "stage");
    expectStatus(["gh pr merge 71 --merge"], 2, "prod");
    expect(guard("gh pr merge 71 --merge", "").stderr).toContain("unknown");
  });

  it("blocks repo-level changes", () => {
    expectStatus(
      [
        "gh repo delete seanfinchg/electa --yes",
        "gh repo edit --visibility public",
        "gh release delete 2026.11.1",
        "gh secret set API_KEY",
        "gh api -X DELETE repos/seanfinchg/electa/rulesets/1",
        "gh api --method PUT repos/seanfinchg/electa/branches/dev/protection",
      ],
      2,
    );
  });

  it("blocks everything that reaches GitHub while the remote hold is on", () => {
    for (const command of [
      "git push -u origin HEAD",
      "gh pr create --base dev --fill",
      "gh repo create seanfinchg/electa --private",
      "gh api -X POST repos/o/r/labels",
    ]) {
      const { status, stderr } = guard(command, "dev", "1");
      expect({ command, status }).toEqual({ command, status: 2 });
      expect(stderr).toContain("remote hold");
    }
    expect(guard("git commit -m x", "dev", "1").status).toBe(0);
    expect(guard("gh pr list", "dev", "1").status).toBe(0);
  });
});
