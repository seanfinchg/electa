import { describe, expect, it } from "vitest";

import { redactAddress } from "@/lib/sources/google-civic/redact.ts";

describe("redactAddress", () => {
  const address = "1 Main St, Springfield, IL 62701";

  it("removes the address as typed", () => {
    expect(redactAddress(`could not look up ${address}`, address)).toBe(
      "could not look up [address]",
    );
  });

  it("removes the address as it appears in a query string", () => {
    const query = new URLSearchParams({ address }).toString();
    expect(redactAddress(`GET /voterinfo?${query} failed`, address)).toBe(
      "GET /voterinfo?address=[address] failed",
    );
  });

  it("removes the percent-encoded address", () => {
    expect(redactAddress(`at ${encodeURIComponent(address)}`, address)).toBe("at [address]");
  });

  it("leaves a detail without the address unchanged", () => {
    expect(redactAddress("HTTP 503", address)).toBe("HTTP 503");
  });
});
