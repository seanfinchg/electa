// Fetches every official URL in src/lib/vote/state-links.json and records the result in
// src/lib/vote/link-check.json, so the "links checked on <date>" line on /vote/<state> is backed
// by a recorded check. Run by hand after editing state-links.json: `pnpm check:vote-links`.
// A few at a time, with Electa's honest User-Agent, so state sites aren't hammered. Sites that
// refuse automated requests (403) are recorded as such and shown on the page as unconfirmed.
import { readFileSync, writeFileSync } from "node:fs";

const path = (file: string) => new URL(`../${file}`, import.meta.url);
const USER_AGENT = "Electa/0.1 (+https://electa.seanfinch.com; nonpartisan election aggregator)";
const CONCURRENCY = 4;
const TIMEOUT_MS = 20_000;

type Check = { url: string; status: number | null; finalUrl: string | null; error: string | null };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// Every string under a key ending in "Url" (officeUrl, registerUrl, sourceUrl, ...).
const collectUrls = (value: unknown, found: Set<string>): Set<string> => {
  if (Array.isArray(value)) {
    for (const item of value) collectUrls(item, found);
    return found;
  }
  if (!isRecord(value)) return found;
  for (const [key, child] of Object.entries(value)) {
    if (key.endsWith("Url") && typeof child === "string") found.add(child);
    else collectUrls(child, found);
  }
  return found;
};

const check = async (url: string): Promise<Check> => {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,*/*" },
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    await response.body?.cancel();
    return { url, status: response.status, finalUrl: response.url, error: null };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return { url, status: null, finalUrl: null, error: message };
  }
};

const urls = [
  ...collectUrls(
    JSON.parse(readFileSync(path("src/lib/vote/state-links.json"), "utf8")),
    new Set<string>(),
  ),
].toSorted();
const results: Check[] = [];
for (let i = 0; i < urls.length; i += CONCURRENCY) {
  results.push(...(await Promise.all(urls.slice(i, i + CONCURRENCY).map(check))));
}

const checkedOn = new Date().toISOString().slice(0, 10);
writeFileSync(
  path("src/lib/vote/link-check.json"),
  `${JSON.stringify({ checkedOn, userAgent: USER_AGENT, results }, null, 2)}\n`,
);

const failed = results.filter((r) => r.status === null || r.status >= 400);
process.stdout.write(`Checked ${results.length} links on ${checkedOn}; ${failed.length} failed.\n`);
for (const r of failed) process.stdout.write(`  ${r.url}: ${r.status ?? r.error}\n`);
if (failed.length > 0) process.exit(1);
