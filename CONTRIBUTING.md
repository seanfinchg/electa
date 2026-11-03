# Contributing to Electa

## Setup

```bash
mise install          # node, pnpm, gitleaks, osv-scanner, actionlint, lefthook
pnpm install          # also installs the git hooks
pnpm check            # what CI and pre-push run
```

On Windows use Git Bash. If `pnpm` isn't on PATH, prefix commands with `mise exec --`.

## Branches

| Branch  | Purpose                        | How changes get in                                              |
| ------- | ------------------------------ | --------------------------------------------------------------- |
| `dev`   | Integration; base for all work | PR from a `<type>/e<n>-<slug>` branch, green CI, auto-merge     |
| `stage` | Pre-release check              | PR from `dev` only, green CI and security scans, merged by hand |
| `prod`  | What users see                 | PR from `stage` only, merged by hand, tagged `YYYY.MM.N`        |

Force-pushing and deleting `dev`, `stage` and `prod` are blocked by rulesets. There is no
required reviewer (a solo author can't approve their own PR), so the required checks are the
gate. Merge commits only: squash and rebase merges are off.

## Making a change

1. `git switch dev && git pull`
2. `git switch -c <type>/e<n>-<slug>`, where `<type>` is `feat`, `fix`, `docs`, `chore` or
   `refactor` and `E-<n>` is the roadmap item.
3. Make the change. `pnpm check` before pushing (pre-push runs it too).
4. `git push -u origin HEAD`, open a PR into `dev` and fill in the template.
5. `gh pr merge <number> --auto --merge`.

## Commit messages and PR descriptions

- Subject ≤ 72 characters, no trailing period. Body optional: up to 8 `- ` bullets, each under
  100 characters. `Fixes #12` / `Refs E-12` trailers are fine.
- PR body: the template's sections, bullets only, ≤ 25 lines, ≤ 3000 characters.
- No AI attribution anywhere (the content policy checks commits, identities, PR text and files).

A `commit-msg` hook and CI enforce both.

## Releases

Once per batch of work worth shipping: `/electa-release stage`, check stage, then
`/electa-release prod`. Merging into `prod` tags the commit `YYYY.MM.N` (America/New_York) and
publishes a GitHub Release with notes grouped by PR label.

## Security

- `pnpm security` runs OSV-Scanner (dependencies) and gitleaks (secrets). CI also runs Semgrep.
  They warn on PRs into dev and block on stage and prod.
- Accepted vulnerabilities go in `osv-scanner.toml` with a reason and an expiry date.
- Secrets live in the host's environment settings and in `.env` locally, never in the repo.
