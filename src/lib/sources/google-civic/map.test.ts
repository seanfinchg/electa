import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { mapVoterInfo } from "@/lib/sources/google-civic/map.ts";
import { VoterInfoSchema } from "@/lib/sources/google-civic/schema.ts";

const fixture = (name: string): unknown =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../../../fixtures/google-civic/${name}`, import.meta.url)),
      "utf8",
    ),
  );

describe("mapVoterInfo", () => {
  const info = mapVoterInfo(VoterInfoSchema.parse(fixture("voterinfo-example.json")));

  it("keeps the election and the source's order of places", () => {
    expect(info.electionName).toBe("Example general election");
    expect(info.places.map((place) => place.kind)).toEqual(["polling", "early", "drop-off"]);
  });

  it("joins the address parts and keeps hours as the source wrote them", () => {
    expect(info.places[0]).toEqual({
      kind: "polling",
      name: "Example Elementary School",
      address: "100 Example St, Exampleville, EX 00000",
      hours: "7:00 AM - 8:00 PM",
    });
  });

  it("says the name is missing rather than inventing one", () => {
    expect(info.places[2]?.name).toBe("Location name not given");
    expect(info.places[2]?.hours).toBeUndefined();
  });

  it("returns no places for an address Google has no data for", () => {
    expect(mapVoterInfo(VoterInfoSchema.parse({})).places).toEqual([]);
  });

  it("rejects a response of the wrong shape", () => {
    expect(VoterInfoSchema.safeParse({ pollingLocations: "x" }).success).toBe(false);
  });
});
