// Builds public/history/past-polls.json (E-44) from FiveThirtyEight's raw polls file, pinned to
// one commit of its CC BY 4.0 data archive. Run it again only to move to a newer commit (update
// src/lib/sources/fivethirtyeight/source.ts first).
//
//   pnpm polls:past:build        (node scripts/build-past-polls.ts)
//
// The download is cached in .local/history.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

import { FTE_RAW_POLLS, rawPollsUrl } from "../src/lib/sources/fivethirtyeight/source.ts";
import { parseDelimited } from "./history/delimited.ts";
import { fteGeneralPolls } from "./history/fte-polls.ts";

const CACHE = ".local/history";
const OUT = "public/history/past-polls.json";

const download = async (): Promise<string> => {
  const file = `${CACHE}/${FTE_RAW_POLLS.id}-${FTE_RAW_POLLS.commit.slice(0, 7)}.csv`;
  if (!existsSync(file)) {
    mkdirSync(CACHE, { recursive: true });
    const response = await fetch(rawPollsUrl(), {
      headers: { "User-Agent": "Electa history build (+https://electa.seanfinch.com)" },
    });
    if (!response.ok) throw new Error(`${rawPollsUrl()}: HTTP ${response.status}`);
    writeFileSync(file, Buffer.from(await response.arrayBuffer()));
  }
  return readFileSync(file, "utf8");
};

const main = async () => {
  const file = fteGeneralPolls(parseDelimited(await download(), ","), {
    commit: FTE_RAW_POLLS.commit,
    committed: FTE_RAW_POLLS.committed,
  });
  const json = JSON.stringify(file);
  writeFileSync(OUT, `${json}\n`);
  const polls = file.races.reduce((sum, race) => sum + race.polls.length, 0);
  const cycles = file.races.map((race) => race.cycle);
  process.stdout.write(
    `past polls: ${file.races.length} races, ${polls} poll questions, ` +
      `${Math.min(...cycles)}–${Math.max(...cycles)}, ${Math.round(json.length / 1024)} KB\n`,
  );
};

await main();
