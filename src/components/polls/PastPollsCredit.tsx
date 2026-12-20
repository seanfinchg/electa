import { SourceUnavailable } from "@/components/ui/SourceUnavailable.tsx";
import { FTE_RAW_POLLS } from "@/lib/sources/fivethirtyeight/source.ts";

const committed = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

// The credit FiveThirtyEight's CC BY 4.0 licence asks for: the source, the licence with a link,
// and what Electa changed. The archive is frozen, so its commit date is the "as of".
export const PastPollsCredit = () => (
  <p className="max-w-3xl text-sm text-muted">
    Data from{" "}
    <a
      href={FTE_RAW_POLLS.url}
      rel="noopener noreferrer"
      className="text-accent underline underline-offset-2"
    >
      FiveThirtyEight
    </a>
    , {FTE_RAW_POLLS.title}, licensed{" "}
    <a
      href={FTE_RAW_POLLS.licence.url}
      rel="noopener noreferrer license"
      className="text-accent underline underline-offset-2"
    >
      {FTE_RAW_POLLS.licence.name}
    </a>
    , as of the archive&apos;s last update on{" "}
    <time dateTime={FTE_RAW_POLLS.committed}>
      {committed.format(new Date(`${FTE_RAW_POLLS.committed}T00:00:00Z`))}
    </time>
    . Electa keeps general-election polls, leaves out sample sizes and reformats the rest; poll and
    vote shares are 538&apos;s. Electa&apos;s average is its own arithmetic on them.
  </p>
);

export const PastPollsUnavailable = ({ reason }: { reason: "missing" | "schema" }) => (
  <SourceUnavailable
    source={{ id: FTE_RAW_POLLS.id, name: FTE_RAW_POLLS.publisher, url: FTE_RAW_POLLS.url }}
    reason={reason === "schema" ? "schema" : "not-configured"}
  />
);
