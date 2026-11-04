import { env } from "@/env.ts";
import { SourceBadge } from "@/components/ui/SourceBadge.tsx";
import { SourceUnavailable } from "@/components/ui/SourceUnavailable.tsx";
import type { VotingPlaceKind } from "@/lib/sources/google-civic/map.ts";
import { GOOGLE_CIVIC } from "@/lib/sources/google-civic/source.ts";
import { voterInfo } from "@/lib/sources/google-civic/voter-info.ts";

const KIND_LABEL: Record<VotingPlaceKind, string> = {
  polling: "Polling place",
  early: "Early voting site",
  "drop-off": "Ballot drop-off",
};

const MIN_LENGTH = 5;
const MAX_LENGTH = 200;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Looks up one address through the Google Civic Information API. The address comes from the
// query string only for this request: it isn't stored or logged. Without GOOGLE_CIVIC_API_KEY
// the section says it isn't connected yet instead of showing a form that can't work.
export const PollingLookup = async ({ searchParams }: Props) => {
  // Awaited first so this renders per request: the key can be added without a rebuild.
  const params = await searchParams;
  if (env.GOOGLE_CIVIC_API_KEY === undefined) {
    return (
      <section aria-labelledby="lookup-heading" className="flex flex-col gap-3">
        <h2 id="lookup-heading" className="text-xl font-semibold text-ink">
          Look up your polling place
        </h2>
        <SourceUnavailable source={GOOGLE_CIVIC} reason="not-configured" />
        <p className="text-sm text-muted">
          Until it is connected, use the official polling place and voter lookup links above.
        </p>
      </section>
    );
  }
  const raw = params["address"];
  const address = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";

  const result =
    address.length >= MIN_LENGTH && address.length <= MAX_LENGTH
      ? await voterInfo(address)
      : undefined;

  return (
    <section aria-labelledby="lookup-heading" className="flex flex-col gap-3">
      <h2 id="lookup-heading" className="text-xl font-semibold text-ink">
        Look up your polling place
      </h2>
      <p className="text-sm text-muted">
        Enter your full home address. It is sent to Google to find your places and isn&apos;t kept
        by Electa. Google only has data in the weeks before an election.
      </p>
      <form method="get" className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="address" className="sr-only">
          Home address
        </label>
        <input
          id="address"
          name="address"
          type="text"
          autoComplete="street-address"
          defaultValue={address}
          minLength={MIN_LENGTH}
          maxLength={MAX_LENGTH}
          required
          placeholder="Street, city, state, ZIP"
          className="min-h-11 flex-1 rounded-card border border-line bg-surface px-3 text-ink"
        />
        <button
          type="submit"
          className="min-h-11 rounded-card bg-accent px-5 font-semibold text-accent-ink"
        >
          Find places
        </button>
      </form>
      {result?.ok === true && <Places result={result} />}
      {result?.ok === false && <SourceUnavailable source={result.source} reason={result.reason} />}
    </section>
  );
};

const Places = ({
  result,
}: {
  result: Extract<Awaited<ReturnType<typeof voterInfo>>, { ok: true }>;
}) => (
  <div className="flex flex-col gap-3">
    {result.data.places.length === 0 ? (
      <p className="rounded-card border border-line bg-surface p-4 text-muted">
        Google has no polling places for this address right now. Use the official links above.
      </p>
    ) : (
      <ul className="flex flex-col gap-2">
        {result.data.places.map((place) => (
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
    <SourceBadge source={result.source} asOf={result.asOf} />
  </div>
);
