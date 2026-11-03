# Roadmap

One row per work item. IDs are permanent (`E-<n>`, never reused). Status: `idea` (needs Sean or
more definition), `ready` (autopilot may take it), `in-progress`, `blocked` (see ATTENTION),
`done`. Priority P1 (next) → P3 (later). `deps` lists items that must be `done` first.

Each `ready` item needs acceptance criteria below the table, so it can be built and checked
without asking anyone.

| ID  | Status      | Priority | Title                                                         | Deps |
| --- | ----------- | -------- | ------------------------------------------------------------- | ---- |
| E-0 | in-progress | P1       | Workflow harness: hooks, CI, skills, harness tasks, docs      |      |
| E-1 | idea        | P1       | App scaffold on the chosen stack, design system, layout shell | E-0  |

## Acceptance criteria

### E-0 Workflow harness

- `pnpm check` green; guard, content policy, commit-msg and PR-body checks tested.
- `harness tasks -p electa` lists the tasks; `harness run electa:check --dry-run` passes.
- CI workflows lint clean with actionlint.

### E-1 App scaffold

- Defined after the kickoff answers.
