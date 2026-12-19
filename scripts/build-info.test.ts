import { describe, expect, it } from "vitest";

import { commitSha, parseDescribe, releaseVersion, type VersionInput } from "./build-info.ts";

const base: VersionInput = {
  tagsAtHead: [],
  nearest: undefined,
  allTags: [],
  context: "local",
  packageVersion: "0.0.0",
  now: new Date("2026-12-17T15:00:00Z"),
};

describe("parseDescribe", () => {
  it("reads the nearest release and the commits since it", () => {
    expect(parseDescribe("2026.12.2-5-gabc1234\n")).toEqual({ tag: "2026.12.2", ahead: 5 });
  });

  it("reads a tag on the commit itself as zero commits ahead", () => {
    expect(parseDescribe("2026.11.10-0-g0123456789")).toEqual({ tag: "2026.11.10", ahead: 0 });
  });

  it("ignores tags that aren't releases", () => {
    expect(parseDescribe("v1.2.3-4-gabc1234")).toBeUndefined();
    expect(parseDescribe("abc1234")).toBeUndefined();
  });
});

describe("releaseVersion", () => {
  it("uses the release tag on the commit", () => {
    expect(releaseVersion({ ...base, tagsAtHead: ["2026.12.3"] })).toBe("2026.12.3");
  });

  it("picks the highest release when the commit has several tags", () => {
    expect(releaseVersion({ ...base, tagsAtHead: ["2026.12.10", "2026.12.9", "other"] })).toBe(
      "2026.12.10",
    );
  });

  it("gives an untagged production build the number release.yml is assigning", () => {
    const input = { ...base, context: "production", allTags: ["2026.12.1", "2026.12.2"] };
    expect(releaseVersion(input)).toBe("2026.12.3");
  });

  it("prefers the tag over the predicted number once release.yml has tagged the commit", () => {
    const input = {
      ...base,
      context: "production",
      tagsAtHead: ["2026.12.2"],
      allTags: ["2026.12.1", "2026.12.2"],
    };
    expect(releaseVersion(input)).toBe("2026.12.2");
  });

  it("doesn't predict a number when the tags couldn't be fetched", () => {
    const input = { ...base, context: "production", allTags: undefined, packageVersion: "0.1.0" };
    expect(releaseVersion(input)).toBe("0.1.0");
  });

  it("shows other builds as the nearest release plus the commits since it", () => {
    const nearest = { tag: "2026.12.2", ahead: 4 };
    expect(releaseVersion({ ...base, context: "deploy-preview", nearest })).toBe("2026.12.2+4");
  });

  it("shows the nearest release alone when the build is on it", () => {
    expect(releaseVersion({ ...base, nearest: { tag: "2026.12.2", ahead: 0 } })).toBe("2026.12.2");
  });

  it("falls back to the package version when there are no releases", () => {
    expect(releaseVersion({ ...base, packageVersion: "0.0.0" })).toBe("0.0.0");
  });
});

describe("commitSha", () => {
  it("accepts a full commit hash", () => {
    const sha = "a1b2c3d4e5f60718293a4b5c6d7e8f9012345678";
    expect(commitSha(` ${sha.toUpperCase()}\n`)).toBe(sha);
  });

  it("rejects anything else", () => {
    expect(commitSha(undefined)).toBeUndefined();
    expect(commitSha("")).toBeUndefined();
    expect(commitSha("a1b2c3d")).toBeUndefined();
  });
});
