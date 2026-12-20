import type { SourceMeta, UnavailableReason } from "@/lib/sources/fetch-source.ts";
import { UNAVAILABLE_WHY } from "@/lib/sources/unavailable-reasons.ts";

// What a section shows when its source fails. Never a blank space or a guess.
export const SourceUnavailable = ({
  source,
  reason,
}: {
  source: SourceMeta;
  reason: UnavailableReason;
}) => (
  <div className="rounded-card border border-line bg-surface-2 p-4 text-muted">
    <p className="font-medium text-ink">This section isn&apos;t available right now.</p>
    <p className="mt-1 text-sm">
      <a
        href={source.url}
        rel="noopener noreferrer"
        className="text-accent underline underline-offset-2"
      >
        {source.name}
      </a>{" "}
      {UNAVAILABLE_WHY[reason]}. We&apos;ll show it again as soon as it&apos;s back.
    </p>
  </div>
);
