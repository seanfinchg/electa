// Builds the 2026 congressional district map, public/geo/house-2026.topo.json, from US
// Census TIGER/Line files (public domain). Run it again only when district plans change.
//
//   node scripts/build-districts.ts
//
// Steps: download one zipped shapefile per state (cached in .local/geo), clip districts to the
// shoreline (TIGER districts extend over water), simplify, project to Albers USA with Alaska
// and Hawaii insets, and write TopoJSON with a `districts` object (property `id`, like "PA-07"
// or "WY-AL") and a `states` object dissolved from it, so both layers line up exactly.
//
// Plans: TIGER2026 `cd120` (mid-decade redraws included) for every state except Missouri, whose
// 2022 map stays in effect for 2026 (TIGER2025 `cd119`). DC's non-voting delegate is left out.
// Sources and caveats: docs/memory/topics/data-sources-research.md.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

import { STATES } from "../src/lib/geo/states.ts";

const CACHE = ".local/geo";
const OUT = "public/geo/house-2026.topo.json";
const MAPSHAPER = "mapshaper@0.7.101";
const USE_2022_PLAN = new Set(["29"]); // Missouri

const urlFor = (fips: string) =>
  USE_2022_PLAN.has(fips)
    ? `https://www2.census.gov/geo/tiger/TIGER2025/CD/tl_2025_${fips}_cd119.zip`
    : `https://www2.census.gov/geo/tiger/TIGER2026/CD/tl_2026_${fips}_cd120.zip`;

const download = async (fips: string): Promise<string> => {
  const zip = `${CACHE}/${fips}.zip`;
  if (existsSync(zip)) return zip;
  mkdirSync(CACHE, { recursive: true });
  const response = await fetch(urlFor(fips), {
    headers: { "User-Agent": "Electa map build (+https://electa.seanfinch.com)" },
  });
  if (!response.ok) throw new Error(`${urlFor(fips)}: HTTP ${response.status}`);
  writeFileSync(zip, Buffer.from(await response.arrayBuffer()));
  return zip;
};

type RunCommands = (commands: string, done: (error: unknown) => void) => void;

const isRunCommands = (value: unknown): value is RunCommands => typeof value === "function";

// mapshaper (MPL-2.0) is a build-time tool only: installed pinned into the cache, never an app
// dependency, and none of its code ships. Its API takes the command string directly, so no shell
// has to quote the expressions.
const loadMapshaper = async (): Promise<(commands: string) => Promise<void>> => {
  const tools = `${CACHE}/tools`;
  const entry = `${tools}/node_modules/mapshaper/mapshaper.js`;
  if (!existsSync(entry)) {
    const result = spawnSync(
      "npm",
      ["install", "--no-save", "--ignore-scripts", "--prefix", tools, MAPSHAPER],
      { stdio: "inherit", shell: process.platform === "win32" },
    );
    if (result.status !== 0) throw new Error(`Installing ${MAPSHAPER} failed`);
  }
  const loaded: unknown = await import(pathToFileURL(entry).href);
  const api =
    typeof loaded === "object" && loaded !== null && "default" in loaded ? loaded.default : loaded;
  const runCommands =
    typeof api === "object" && api !== null && "runCommands" in api ? api.runCommands : undefined;
  if (!isRunCommands(runCommands)) throw new Error("mapshaper API not found");
  return (commands) =>
    new Promise((resolve, reject) => {
      runCommands(commands, (error) => {
        if (error === null || error === undefined) resolve();
        else reject(error instanceof Error ? error : new Error(JSON.stringify(error)));
      });
    });
};

const main = async () => {
  const zips: string[] = [];
  // Politely, one at a time; cached after the first run.
  for (const state of STATES.filter((info) => info.postal !== "DC")) {
    zips.push(await download(state.fips));
    process.stdout.write(`${state.postal} `);
  }
  process.stdout.write("\n");

  const postalByFips = Object.fromEntries(STATES.map((state) => [state.fips, state.postal]));
  const expression = [
    `var p = ${JSON.stringify(postalByFips).replaceAll('"', "'")}[STATEFP]`,
    "var cd = (typeof CD120FP !== 'undefined' && CD120FP) ? CD120FP : CD119FP",
    "id = p + '-' + ((cd === '00' || cd === '98') ? 'AL' : cd)",
    "state = p",
  ].join("; ");
  const notWater =
    "(typeof CD120FP === 'undefined' || CD120FP !== 'ZZ') && (typeof CD119FP === 'undefined' || CD119FP !== 'ZZ')";

  mkdirSync("public/geo", { recursive: true });
  const run = await loadMapshaper();
  await run(
    [
      `-i ${zips.join(" ")} combine-files`,
      "-merge-layers force name=districts",
      `-filter "${notWater}"`,
      `-each "${expression}"`,
      "-filter-fields id,state",
      "-clip node_modules/us-atlas/nation-10m.json",
      "-simplify 4% weighted keep-shapes",
      "-proj albersusa",
      "-dissolve state + name=states",
      `-o format=topojson quantization=20000 target=* ${OUT}`,
    ].join(" "),
  );
  process.stdout.write(`Wrote ${OUT}\n`);
};

await main();
