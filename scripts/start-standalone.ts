// Runs the production build the way the Docker image does: Next's standalone server, with the
// static assets and public/ copied next to it (Next leaves those to the deployer).
// Usage: node scripts/start-standalone.ts [--port 3000]   (after `pnpm build`)
import { spawn } from "node:child_process";
import { cpSync, existsSync } from "node:fs";

const STANDALONE = ".next/standalone";
if (!existsSync(`${STANDALONE}/server.js`)) {
  process.stderr.write("No standalone build. Run `pnpm build` first.\n");
  process.exit(1);
}
cpSync(".next/static", `${STANDALONE}/.next/static`, { recursive: true });
if (existsSync("public")) cpSync("public", `${STANDALONE}/public`, { recursive: true });

const flag = process.argv.indexOf("--port");
const port = (flag === -1 ? undefined : process.argv[flag + 1]) ?? process.env["PORT"] ?? "3000";
const server = spawn(process.execPath, [`${STANDALONE}/server.js`], {
  stdio: "inherit",
  env: { ...process.env, PORT: port, HOSTNAME: process.env["HOSTNAME"] ?? "127.0.0.1" },
});
server.on("exit", (code) => process.exit(code ?? 0));
