// Enforces .claude/rules/styling.md mechanically, so it doesn't rely on review:
//   - no `sx` props, `style={{ }}` props, `styled(` or emotion imports (MUI is styled with Tailwind
//     classes only)
//   - no Tailwind palette colours (`bg-blue-600`) and no arbitrary values (`p-[13px]`,
//     `bg-[#fff]`): design tokens only
//   - no hex colours in components (they belong in src/theme/tokens.css)
// Run by `pnpm check`. Prints file:line for each problem and exits 1 if there are any.
// Usage: node scripts/check-styles.ts [files...]   (default: every .tsx/.ts/.css under src/)
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const PALETTE =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black|white";

type Rule = { name: string; pattern: RegExp; applies: (path: string) => boolean };

const isComponent = (path: string) => path.endsWith(".tsx");
const isCode = (path: string) => /\.(tsx?|css)$/.test(path) && !path.endsWith(".test.ts");
// The theme is where colours are allowed to live.
const outsideTheme = (path: string) => !path.replaceAll("\\", "/").includes("src/theme/");

export const RULES: readonly Rule[] = [
  { name: "sx prop (use className)", pattern: /\ssx=\{/, applies: isComponent },
  { name: "inline style prop (use className)", pattern: /\sstyle=\{\{/, applies: isComponent },
  { name: "styled() (use className)", pattern: /\bstyled\(/, applies: isComponent },
  {
    name: "emotion import (use className)",
    pattern: /from\s+["']@emotion\/(styled|css)["']/,
    applies: isCode,
  },
  {
    name: "Tailwind palette colour (use a token)",
    pattern: new RegExp(
      `(?<![\\w-])(?:[a-z]+:)*(?:bg|text|fill|stroke|border|ring|outline|from|to|via|divide|shadow|accent|caret|decoration)-(?:${PALETTE})(?:-\\d{2,3})?(?![\\w-])`,
    ),
    applies: (path) => isComponent(path) && outsideTheme(path),
  },
  {
    name: "Tailwind arbitrary value (use a token or scale)",
    pattern: /(?:^|[\s"'`])(?:[a-z]+:)*[a-z][\w-]*-\[[^\]\s]+\]/,
    applies: isComponent,
  },
  {
    name: "hex colour (define it in src/theme/tokens.css)",
    pattern: /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![\w-])/,
    applies: (path) => isComponent(path) && outsideTheme(path),
  },
];

export const findProblems = (path: string, text: string): string[] =>
  text.split(/\r?\n/).flatMap((line, index) => {
    // Comments may mention what they forbid.
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) return [];
    return RULES.filter((rule) => rule.applies(path) && rule.pattern.test(line)).map(
      (rule) => `${path}:${index + 1}: ${rule.name}`,
    );
  });

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

if (import.meta.main) {
  const files = process.argv.length > 2 ? process.argv.slice(2) : walk("src").filter(isCode);
  const problems = files.flatMap((file) => findProblems(file, readFileSync(file, "utf8")));
  if (problems.length > 0) {
    process.stderr.write(`Styling rules (.claude/rules/styling.md):\n  ${problems.join("\n  ")}\n`);
    process.exit(1);
  }
  process.stdout.write(`Styling rules: ${files.length} files clean\n`);
}
