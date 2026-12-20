import { SourceBadge } from "@/components/ui/SourceBadge.tsx";
import type { SourceMeta } from "@/lib/sources/fetch-source.ts";
import { VOTEHUB, VOTEHUB_LICENCE } from "@/lib/sources/votehub/source.ts";

// The credit VoteHub's CC BY 4.0 licence asks for: the source, the licence with a link, and a
// note that Electa has changed the presentation. Shown on every page that shows polls.
// `source` is the result's own, so a saved copy (the live read failed) is labelled as one.
export const PollAttribution = ({
  asOf,
  source = VOTEHUB,
}: {
  asOf: string;
  source?: SourceMeta;
}) => (
  <div className="flex flex-col gap-1">
    <SourceBadge source={source} asOf={asOf} />
    <p className="text-sm text-muted">
      Polling data from{" "}
      <a
        href={VOTEHUB.url}
        rel="noopener noreferrer"
        className="text-accent underline underline-offset-2"
      >
        VoteHub
      </a>
      , licensed{" "}
      <a
        href={VOTEHUB_LICENCE.url}
        rel="noopener noreferrer license"
        className="text-accent underline underline-offset-2"
      >
        {VOTEHUB_LICENCE.name}
      </a>
      . Electa selects general-election polls and reformats them; each poll links to its original
      release. Electa doesn&apos;t conduct polls or change their numbers; its average is its own
      arithmetic on them, with the method shown.
    </p>
  </div>
);
