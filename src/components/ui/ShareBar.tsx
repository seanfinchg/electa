import type { ReactNode } from "react";

import type { Party } from "@/lib/races/types.ts";

// Party colours follow the US convention; anything that isn't a party (a candidate the source
// gives no party for, "Approve") is drawn in a neutral tone. The text label always carries the
// meaning, so colour is never the only encoding.
export type ShareTone = Party | "neutral";

const FILL: Readonly<Record<ShareTone, string>> = {
  democratic: "fill-dem",
  republican: "fill-rep",
  independent: "fill-ind",
  other: "fill-ind",
  neutral: "fill-muted",
};

// One labelled share: the label, the share as text, and a bar (an SVG width, so no inline
// styles). `percent` is 0–100; undefined draws an empty track.
export const ShareBar = ({
  label,
  value,
  percent,
  tone,
  note,
}: {
  label: ReactNode;
  value: string;
  percent: number | undefined;
  tone: ShareTone;
  note?: ReactNode;
}) => (
  <div className="flex flex-col gap-1">
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <span className="font-medium text-ink">{label}</span>
      <span className="shrink-0 tabular-nums text-ink">{value}</span>
    </div>
    <svg viewBox="0 0 100 6" preserveAspectRatio="none" className="h-2 w-full" aria-hidden="true">
      <rect width="100" height="6" rx="3" className="fill-surface-2" />
      <rect width={percent ?? 0} height="6" rx="3" className={FILL[tone]} />
    </svg>
    {note}
  </div>
);
