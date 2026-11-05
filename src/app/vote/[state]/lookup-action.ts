"use server";

import { IDLE, parseAddress, toLookupState, type LookupState } from "@/app/vote/[state]/lookup.ts";
import { voterInfo } from "@/lib/sources/google-civic/voter-info.ts";

// Runs the polling place lookup as a POST so the visitor's address never lands in a URL (browser
// history, server logs, Referer). Reachable by any POST, so it only reads public data and checks
// its input; nothing is written.
export const lookUpPollingPlaces = async (
  _previous: LookupState,
  form: FormData,
): Promise<LookupState> => {
  const address = parseAddress(form.get("address"));
  if (address === undefined) return form.has("address") ? { status: "invalid" } : IDLE;
  return toLookupState(address, await voterInfo(address));
};
