"use client";

import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { useState } from "react";

import {
  filterPolls,
  isPopulationChoice,
  pollsterOptions,
  populationOptions,
  type PopulationChoice,
} from "@/components/polls/poll-filter.ts";
import { PollAnswers } from "@/components/polls/PollAnswers.tsx";
import { PollDetails } from "@/components/polls/PollDetails.tsx";
import { PollTrendChart } from "@/components/polls/PollTrendChart.tsx";
import type { PollAverage } from "@/lib/polls/average.ts";
import type { TrendSeries } from "@/lib/polls/trend.ts";
import type { Poll } from "@/lib/polls/types.ts";

const ALL = "all";

type Props = {
  polls: readonly Poll[];
  series: TrendSeries | undefined;
  average: PollAverage | undefined;
};

// A race's polls over time and in full, filterable by population and pollster. The filters only
// change which polls are marked and listed; the average line always follows its stated method.
export const RacePollsExplorer = ({ polls, series, average }: Props) => {
  const [population, setPopulation] = useState<PopulationChoice | undefined>(undefined);
  const [pollster, setPollster] = useState<string | undefined>(undefined);
  const shown = filterPolls(polls, {
    ...(population === undefined ? {} : { population }),
    ...(pollster === undefined ? {} : { pollster }),
  });
  const visible = new Set(shown.map((poll) => poll.id));
  const populations = populationOptions(polls);
  const pollsters = pollsterOptions(polls);

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row">
        <TextField
          select
          id="poll-population"
          size="small"
          label="Who was asked"
          value={population ?? ALL}
          onChange={(event) => {
            const value: unknown = event.target.value;
            setPopulation(isPopulationChoice(value) ? value : undefined);
          }}
          className="sm:w-64"
        >
          <MenuItem value={ALL}>Everyone polled ({polls.length})</MenuItem>
          {populations.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label} ({option.count})
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          id="poll-pollster"
          size="small"
          label="Pollster"
          value={pollster ?? ALL}
          onChange={(event) => {
            const value = event.target.value;
            setPollster(pollsters.some((option) => option.value === value) ? value : undefined);
          }}
          className="sm:w-72"
        >
          <MenuItem value={ALL}>All pollsters ({pollsters.length})</MenuItem>
          {pollsters.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label} ({option.count})
            </MenuItem>
          ))}
        </TextField>
      </div>
      <p className="text-sm text-muted" aria-live="polite">
        Showing {shown.length} of {polls.length} polls. Filters don&apos;t change Electa&apos;s
        average.
      </p>

      {series !== undefined && (
        <section aria-labelledby="trend-heading" className="flex flex-col gap-3">
          <h2 id="trend-heading" className="text-xl font-semibold text-ink">
            Polls over time
          </h2>
          <div className="rounded-card border border-line bg-surface p-4">
            <PollTrendChart series={series} average={average} visible={visible} />
          </div>
        </section>
      )}

      <section aria-labelledby="polls-heading" className="flex flex-col gap-3">
        <h2 id="polls-heading" className="text-xl font-semibold text-ink">
          Every poll
        </h2>
        {shown.length === 0 ? (
          <p className="rounded-card border border-line bg-surface p-4 text-muted">
            No polls match these filters.
          </p>
        ) : (
          <ol className="flex flex-col gap-3">
            {shown.map((poll) => (
              <li
                key={poll.id}
                className="flex flex-col gap-2 rounded-card border border-line bg-surface p-4"
              >
                <h3 className="font-semibold text-ink">{poll.pollster}</h3>
                <PollAnswers answers={poll.answers} />
                <PollDetails poll={poll} />
                {poll.sourceUrl === undefined ? (
                  <p className="text-sm text-muted">No link to the original release.</p>
                ) : (
                  <a
                    href={poll.sourceUrl}
                    rel="noopener noreferrer nofollow"
                    className="w-fit text-sm text-accent underline underline-offset-2"
                  >
                    Original release from {poll.pollster}
                  </a>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
};
