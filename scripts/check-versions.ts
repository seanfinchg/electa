// Fails when the Node or pnpm pins disagree between files. Run by `pnpm check`.
//   Node: mise.toml must match package.json "engines.node", and the Dockerfile FROM line if
//         there is a Dockerfile, and NODE_VERSION in netlify.toml if there is one.
//   pnpm: mise.toml must match package.json "packageManager".
import { existsSync, readFileSync } from "node:fs";

const path = (file: string) => new URL(`../${file}`, import.meta.url);
const read = (file: string) => readFileSync(path(file), "utf8");

const match = (text: string, pattern: RegExp, what: string) => {
  const found = pattern.exec(text)?.[1];
  if (found === undefined) throw new Error(`Could not find ${what}`);
  return found;
};

type Pin = { tool: string; mise: string; other: string; otherFile: string };

const mise = read("mise.toml");
const pkg = read("package.json");
const node = match(mise, /^node\s*=\s*"([^"]+)"/m, "node in mise.toml");
const pins: Pin[] = [
  {
    tool: "node",
    mise: node,
    other: match(pkg, /"node":\s*"([^"]+)"/, "engines.node in package.json"),
    otherFile: "package.json engines.node",
  },
  {
    tool: "pnpm",
    mise: match(mise, /^pnpm\s*=\s*"([^"]+)"/m, "pnpm in mise.toml"),
    other: match(pkg, /"packageManager":\s*"pnpm@([^"]+)"/, "packageManager"),
    otherFile: "package.json packageManager",
  },
];
if (existsSync(path("Dockerfile"))) {
  pins.push({
    tool: "node",
    mise: node,
    other: match(read("Dockerfile"), /^FROM node:([\d.]+)/m, "FROM node:<version> in Dockerfile"),
    otherFile: "Dockerfile",
  });
}
if (existsSync(path("netlify.toml"))) {
  pins.push({
    tool: "node",
    mise: node,
    other: match(
      read("netlify.toml"),
      /^\s*NODE_VERSION\s*=\s*"([^"]+)"/m,
      "NODE_VERSION in netlify.toml",
    ),
    otherFile: "netlify.toml",
  });
}

const problems = pins
  .filter((pin) => pin.mise !== pin.other)
  .map(
    (pin) =>
      `${pin.tool}: mise.toml has ${pin.mise} but ${pin.otherFile} has ${pin.other}. Make them match in this PR.`,
  );

if (problems.length > 0) {
  process.stderr.write(`Version pins disagree:\n  ${problems.join("\n  ")}\n`);
  process.exit(1);
}
process.stdout.write(`Version pins agree: node ${node}, pnpm ${pins[1]?.mise ?? "?"}\n`);
