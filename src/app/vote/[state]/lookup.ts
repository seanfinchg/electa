import { z } from "zod";

import type { SourceMeta, SourceResult, UnavailableReason } from "@/lib/sources/fetch-source.ts";
import type { VoterInfo } from "@/lib/sources/google-civic/map.ts";

export const ADDRESS_MIN = 5;
export const ADDRESS_MAX = 200;

const AddressSchema = z.string().trim().min(ADDRESS_MIN).max(ADDRESS_MAX);

// The form field arrives as FormData (unknown until parsed). Undefined means "not a usable
// address", so no lookup is sent.
export const parseAddress = (value: unknown): string | undefined => {
  const parsed = AddressSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
};

// What the lookup form shows. The address is kept only in this form's state so the field stays
// filled after a lookup; it is never put in the URL, stored or logged.
export type LookupState =
  | { status: "idle" }
  | { status: "invalid" }
  | { status: "found"; address: string; info: VoterInfo; asOf: string; source: SourceMeta }
  | { status: "unavailable"; address: string; reason: UnavailableReason; source: SourceMeta }
  | { status: "rate-limited"; address: string; retryAfterSeconds: number };

export const IDLE: LookupState = { status: "idle" };

// What a visitor who has looked up too many addresses is told, in whole minutes.
export const rateLimitText = (retryAfterSeconds: number): string => {
  const minutes = Math.max(Math.ceil(retryAfterSeconds / 60), 1);
  return `You've looked up several addresses in a short time. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}, or use the official links above.`;
};

// The failure detail stays on the server; the visitor sees the source and the reason only.
export const toLookupState = (address: string, result: SourceResult<VoterInfo>): LookupState =>
  result.ok
    ? { status: "found", address, info: result.data, asOf: result.asOf, source: result.source }
    : { status: "unavailable", address, reason: result.reason, source: result.source };
