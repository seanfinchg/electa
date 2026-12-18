"use server";

import { headers } from "next/headers";

import { IDLE, parseAddress, toLookupState, type LookupState } from "@/app/vote/[state]/lookup.ts";
import { clientKey, createRateLimiter } from "@/lib/rate-limit.ts";
import { voterInfo } from "@/lib/sources/google-civic/voter-info.ts";

// Each lookup spends Google Civic quota, so one visitor gets 10 lookups per 10 minutes. The
// limiter is in memory and per instance only (src/lib/rate-limit.ts, DECISIONS D-32).
const checkRate = createRateLimiter({ limit: 10, windowMs: 10 * 60_000 });

// Runs the polling place lookup as a POST so the visitor's address never lands in a URL (browser
// history, server logs, Referer). Reachable by any POST, so it only reads public data and checks
// its input and its rate; nothing is written.
export const lookUpPollingPlaces = async (
  _previous: LookupState,
  form: FormData,
): Promise<LookupState> => {
  const address = parseAddress(form.get("address"));
  if (address === undefined) return form.has("address") ? { status: "invalid" } : IDLE;
  const rate = await checkRate(clientKey(await headers()));
  if (!rate.ok) {
    return { status: "rate-limited", address, retryAfterSeconds: rate.retryAfterSeconds };
  }
  return toLookupState(address, await voterInfo(address));
};
