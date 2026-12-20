import type { UnavailableReason } from "@/lib/sources/fetch-source.ts";

// Why a source failed, in words a visitor can read: "<source> couldn't be reached".
export const UNAVAILABLE_WHY: Readonly<Record<UnavailableReason, string>> = {
  network: "couldn't be reached",
  timeout: "took too long to respond",
  http: "returned an error",
  "rate-limited": "is limiting requests right now",
  schema: "sent data in a format we didn't expect",
  "not-configured": "isn't connected yet",
};
