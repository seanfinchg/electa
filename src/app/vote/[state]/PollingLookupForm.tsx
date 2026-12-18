"use client";

import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import { useActionState } from "react";

import { lookUpPollingPlaces } from "@/app/vote/[state]/lookup-action.ts";
import {
  ADDRESS_MAX,
  ADDRESS_MIN,
  IDLE,
  rateLimitText,
  type LookupState,
} from "@/app/vote/[state]/lookup.ts";
import { SourceUnavailable } from "@/components/ui/SourceUnavailable.tsx";
import { formatTimestamp } from "@/lib/format/as-of.ts";
import type { VotingPlaceKind } from "@/lib/sources/google-civic/map.ts";

const KIND_LABEL: Record<VotingPlaceKind, string> = {
  polling: "Polling place",
  early: "Early voting site",
  "drop-off": "Ballot drop-off",
};

// The address is posted to a server action, never put in the URL.
export const PollingLookupForm = () => {
  const [state, action, pending] = useActionState(lookUpPollingPlaces, IDLE);
  const address =
    state.status === "found" || state.status === "unavailable" || state.status === "rate-limited"
      ? state.address
      : "";

  return (
    <div className="flex flex-col gap-3">
      <form action={action} className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <TextField
          name="address"
          label="Home address"
          placeholder="Street, city, state, ZIP"
          autoComplete="street-address"
          defaultValue={address}
          required
          className="flex-1"
          error={state.status === "invalid"}
          helperText={
            state.status === "invalid" ? `Enter ${ADDRESS_MIN} to ${ADDRESS_MAX} characters.` : " "
          }
          slotProps={{ htmlInput: { minLength: ADDRESS_MIN, maxLength: ADDRESS_MAX } }}
        />
        <Button type="submit" variant="contained" disabled={pending} className="min-h-14">
          {pending ? "Looking up…" : "Find places"}
        </Button>
      </form>
      <div aria-live="polite">
        <LookupResult state={state} />
      </div>
    </div>
  );
};

const LookupResult = ({ state }: { state: LookupState }) => {
  if (state.status === "found") return <Places state={state} />;
  if (state.status === "unavailable")
    return <SourceUnavailable source={state.source} reason={state.reason} />;
  if (state.status === "rate-limited") {
    return (
      <p className="rounded-card border border-line bg-surface p-4 text-muted">
        {rateLimitText(state.retryAfterSeconds)}
      </p>
    );
  }
  return null;
};

const Places = ({ state }: { state: Extract<LookupState, { status: "found" }> }) => (
  <div className="flex flex-col gap-3">
    {state.info.places.length === 0 ? (
      <p className="rounded-card border border-line bg-surface p-4 text-muted">
        Google has no polling places for this address right now. Use the official links above.
      </p>
    ) : (
      <ul className="flex flex-col gap-2">
        {state.info.places.map((place) => (
          <li
            key={`${place.kind}-${place.name}-${place.address}`}
            className="rounded-card border border-line bg-surface p-4"
          >
            <p className="text-sm text-muted">{KIND_LABEL[place.kind]}</p>
            <p className="font-semibold text-ink">{place.name}</p>
            <p className="text-ink">{place.address}</p>
            {place.hours !== undefined && <p className="text-muted">Hours: {place.hours}</p>}
          </li>
        ))}
      </ul>
    )}
    <p className="text-sm text-muted">
      Source:{" "}
      <a
        href={state.source.url}
        rel="noopener noreferrer"
        className="text-accent underline underline-offset-2"
      >
        {state.source.name}
      </a>
      {state.info.electionName !== undefined && <> for {state.info.electionName}</>}
      {" · "}as of <time dateTime={state.asOf}>{formatTimestamp(state.asOf)}</time>. Polling place
      data provided by Google, listed in the order Google returned it. Confirm with your county
      election office before you go.
    </p>
  </div>
);
