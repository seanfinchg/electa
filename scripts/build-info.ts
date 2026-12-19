// Which build is running: the release version, the commit and the deploy context. Worked out once
// by next.config.ts at build time, so the running site never calls git.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { z } from "zod";

import { nextVersion } from "./release-version.ts";

export type BuildInfo = {
  version: string;
  commit: string | undefined;
  context: string;
};

type ReleaseTag = { tag: string; ahead: number };

const RELEASE_TAG = /^\d{4}\.\d{2}\.[1-9]\d*$/;
const COMMIT_SHA = /^[0-9a-f]{40}$/;

const releaseNumber = (tag: string): number[] => tag.split(".").map(Number);

const compareReleases = (a: string, b: string): number => {
  const [x, y] = [releaseNumber(a), releaseNumber(b)];
  return (x[0] ?? 0) - (y[0] ?? 0) || (x[1] ?? 0) - (y[1] ?? 0) || (x[2] ?? 0) - (y[2] ?? 0);
};

// `git describe --long` prints "2026.12.2-5-gabc1234": the nearest tag and the commits since it.
export const parseDescribe = (output: string): ReleaseTag | undefined => {
  const match = /^(.+)-(\d+)-g[0-9a-f]+$/.exec(output.trim());
  const tag = match?.[1];
  if (tag === undefined || !RELEASE_TAG.test(tag)) return undefined;
  return { tag, ahead: Number(match?.[2]) };
};

export type VersionInput = {
  // Release tags on the commit being built.
  tagsAtHead: readonly string[];
  // The nearest release tag behind the commit, if git could find one.
  nearest: ReleaseTag | undefined;
  // Every tag in the repo, or undefined when they couldn't be read (a failed fetch).
  allTags: readonly string[] | undefined;
  context: string;
  packageVersion: string;
  now: Date;
};

// A tagged commit is that release. A production build that isn't tagged yet is the release that
// release.yml is creating for it right now (it tags every merge into prod as Netlify builds it),
// so it gets the same number release.yml computes. Anything else is the nearest release plus the
// commits since it, or the package.json version when there are no releases to go on.
export const releaseVersion = (input: VersionInput): string => {
  const tagged = input.tagsAtHead.filter((tag) => RELEASE_TAG.test(tag)).toSorted(compareReleases);
  const atHead = tagged.at(-1);
  if (atHead !== undefined) return atHead;
  if (input.context === "production" && input.allTags !== undefined) {
    return nextVersion(input.now, input.allTags);
  }
  if (input.nearest !== undefined) {
    const { tag, ahead } = input.nearest;
    return ahead > 0 ? `${tag}+${ahead}` : tag;
  }
  return input.packageVersion;
};

export const commitSha = (value: string | undefined): string | undefined => {
  const sha = value?.trim().toLowerCase();
  return sha !== undefined && COMMIT_SHA.test(sha) ? sha : undefined;
};

const git = (args: readonly string[]): string | undefined => {
  const result = spawnSync("git", args, { encoding: "utf8", timeout: 60_000 });
  return result.status === 0 ? result.stdout.trim() : undefined;
};

const lines = (output: string): string[] => output.split(/\r?\n/).filter((line) => line !== "");

// Netlify may build from a shallow clone without tags; fetch them (and the history `describe`
// needs) before reading. Returns false when the fetch fails, so tags aren't trusted.
const fetchTags = (): boolean => {
  const shallow = git(["rev-parse", "--is-shallow-repository"]) === "true";
  const args = ["fetch", "--quiet", "--tags", ...(shallow ? ["--unshallow"] : []), "origin"];
  const fetched = git(args) !== undefined;
  if (!fetched) process.stderr.write("build-info: could not fetch git tags\n");
  return fetched;
};

const PackageJson = z.object({ version: z.string().min(1) });

const packageVersion = (): string => {
  const parsed = PackageJson.safeParse(JSON.parse(readFileSync("package.json", "utf8")));
  return parsed.success ? parsed.data.version : "0.0.0";
};

// `fallbackContext` names builds outside Netlify ("local" for next build, "development" for
// next dev). Netlify sets CONTEXT (production, deploy-preview, branch-deploy) and COMMIT_REF.
export const collectBuildInfo = (
  env: Readonly<Record<string, string | undefined>>,
  fallbackContext: string,
): BuildInfo => {
  const netlifyContext = env["CONTEXT"]?.trim();
  const context =
    netlifyContext === undefined || netlifyContext === "" ? fallbackContext : netlifyContext;
  const tagsTrusted = env["NETLIFY"] === "true" ? fetchTags() : true;
  const allTags = git(["tag", "--list"]);
  const describe = git(["describe", "--tags", "--long", "--match", "[0-9]*.[0-9]*.[0-9]*"]);
  const version = releaseVersion({
    tagsAtHead: lines(git(["tag", "--points-at", "HEAD"]) ?? ""),
    nearest: describe === undefined ? undefined : parseDescribe(describe),
    allTags: tagsTrusted && allTags !== undefined ? lines(allTags) : undefined,
    context,
    packageVersion: packageVersion(),
    now: new Date(),
  });
  return { version, commit: commitSha(env["COMMIT_REF"] ?? git(["rev-parse", "HEAD"])), context };
};
