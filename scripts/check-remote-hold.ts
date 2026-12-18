// pre-push hook: refuses every push while .remote-hold exists (docs/DECISIONS.md D-5).
// Sean lifts the hold by deleting the file.
// Usage (from lefthook.yml): node scripts/check-remote-hold.ts
import { existsSync } from "node:fs";

if (existsSync(".remote-hold")) {
  process.stderr.write(
    "Push refused: remote hold is on (.remote-hold). Sean lifts it by deleting the file.\n",
  );
  process.exit(1);
}
