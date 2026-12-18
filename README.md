# Electa

One place for US politics: how and where to vote, polls, electoral maps, races, results,
officials and news, pulled from public sources and credited to them.

Electa owns no data. It aggregates, labels and presents. See [docs/VISION.md](docs/VISION.md)
for what it is and [docs/DATA-SOURCES.md](docs/DATA-SOURCES.md) for where every number comes
from.

Live at [electa.seanfinch.com](https://electa.seanfinch.com). Licensed under [MIT](LICENSE).

## Develop

```bash
mise install && pnpm install
pnpm check
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for branches, commits and releases.

## Workflow tooling

| Tool                 | What it does                                                                     |
| -------------------- | -------------------------------------------------------------------------------- |
| `lefthook.yml`       | Git hooks: format, lint, secrets, content policy, commit message, pre-push check |
| `.github/workflows/` | CI (check, policy, security), PR description check, labels, releases             |
| `scripts/`           | The checks behind all of the above, runnable with `node scripts/<name>.ts`       |
