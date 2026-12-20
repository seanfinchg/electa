"use client";

import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { useState } from "react";

import { HUB_SORTS, isHubSort, sortHubRows, type HubRow, type HubSort } from "@/app/polls/hub.ts";
import { pollCount } from "@/app/polls/polls-view.ts";
import { LinkCard } from "@/components/ui/LinkCard.tsx";
import { formatAverage } from "@/lib/polls/average.ts";
import { formatShortDate } from "@/lib/polls/format.ts";

const SORT_LABEL: Readonly<Record<HubSort, string>> = {
  recent: "Most recent poll",
  count: "Most polls",
};

// Every race with polls, sortable by the latest poll or by how many polls it has.
export const PollsHubList = ({ rows }: { rows: readonly HubRow[] }) => {
  const [sort, setSort] = useState<HubSort>("recent");
  const sorted = sortHubRows(rows, sort);
  return (
    <section aria-label="Races with polls" className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <ToggleButtonGroup
          exclusive
          size="small"
          value={sort}
          aria-label="Sort races"
          onChange={(_event, value: unknown) => {
            if (isHubSort(value)) setSort(value);
          }}
          className="w-fit bg-surface"
        >
          {HUB_SORTS.map((option) => (
            <ToggleButton key={option} value={option} className="px-3 normal-case">
              {SORT_LABEL[option]}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <p className="text-sm text-muted" aria-live="polite">
          {rows.length} races, sorted by {SORT_LABEL[sort].toLowerCase()}
        </p>
      </div>
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {sorted.map((row) => (
          <li key={row.key}>
            <LinkCard href={row.href}>
              <div className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-lg font-semibold text-ink">
                    {row.title}{" "}
                    <span className="text-base font-normal text-muted">{row.officeTitle}</span>
                  </h2>
                  <span className="shrink-0 text-sm text-muted">{pollCount(row.pollCount)}</span>
                </div>
                {row.average === undefined ? (
                  <p className="text-sm text-muted">No Electa average yet (too few pollsters).</p>
                ) : (
                  <p className="text-ink">
                    <span className="text-sm text-muted">Electa average: </span>
                    {row.average.shares.map((share, index) => (
                      <span key={share.name}>
                        {index > 0 ? ", " : ""}
                        {share.name}{" "}
                        <span className="font-semibold tabular-nums">
                          {formatAverage(share.value)}
                        </span>
                      </span>
                    ))}
                    <span className="text-sm text-muted">
                      {" "}
                      (as of {formatShortDate(row.average.date)})
                    </span>
                  </p>
                )}
                <p className="text-sm text-muted">
                  Latest: {row.latestPollster}, ended {formatShortDate(row.latestEnd)}
                </p>
              </div>
            </LinkCard>
          </li>
        ))}
      </ul>
    </section>
  );
};
