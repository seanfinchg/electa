import { connection } from "next/server";

import { PollingLookupForm } from "@/app/vote/[state]/PollingLookupForm.tsx";
import { env } from "@/env.ts";
import { SourceUnavailable } from "@/components/ui/SourceUnavailable.tsx";
import { GOOGLE_CIVIC } from "@/lib/sources/google-civic/source.ts";

// The polling place lookup section. Without GOOGLE_CIVIC_API_KEY it says the source isn't
// connected yet instead of showing a form that can't work.
export const PollingLookup = async () => {
  // Read at request time so the key can be added without a rebuild.
  await connection();
  const configured = env.GOOGLE_CIVIC_API_KEY !== undefined;
  return (
    <section aria-labelledby="lookup-heading" className="flex flex-col gap-3">
      <h2 id="lookup-heading" className="text-xl font-semibold text-ink">
        Look up your polling place
      </h2>
      {configured ? (
        <>
          <p className="text-sm text-muted">
            Enter your full home address. Electa sends it to Google to find your places and
            doesn&apos;t store or log it. Google only has data in the weeks before an election.
          </p>
          <PollingLookupForm />
        </>
      ) : (
        <>
          <SourceUnavailable source={GOOGLE_CIVIC} reason="not-configured" />
          <p className="text-sm text-muted">
            Until it is connected, use the official polling place and voter lookup links above.
          </p>
        </>
      )}
    </section>
  );
};
