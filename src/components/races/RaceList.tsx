"use client";

import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { useState } from "react";

import { filterRaces, RACE_FILTERS, type RaceFilter } from "@/components/races/race-filter.ts";
import { RaceDetailCard } from "@/components/races/RaceDetailCard.tsx";
import type { RaceDetail } from "@/lib/races/race-detail.ts";

const FILTER_LABEL: Readonly<Record<RaceFilter, string>> = {
  all: "All",
  "not-called": "Not yet called",
  called: "Called",
  closest: "Closest",
};

// Cards rendered at first; the House has 435 races.
const PAGE = 24;

const isFilter = (value: unknown): value is RaceFilter =>
  RACE_FILTERS.some((filter) => filter === value);

// Every race for an office, filterable by status and searchable by place or candidate.
export const RaceList = ({ races, label }: { races: readonly RaceDetail[]; label: string }) => {
  const [filter, setFilter] = useState<RaceFilter>("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const matching = filterRaces(races, filter, query);
  const shown = matching.slice(0, limit);

  return (
    <section aria-label={label} className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <ToggleButtonGroup
          exclusive
          size="small"
          value={filter}
          aria-label="Show races"
          onChange={(_event, value: unknown) => {
            if (isFilter(value)) {
              setFilter(value);
              setLimit(PAGE);
            }
          }}
          className="bg-surface"
        >
          {RACE_FILTERS.map((option) => (
            <ToggleButton key={option} value={option} className="px-3 normal-case">
              {FILTER_LABEL[option]}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <TextField
          id={`${label.toLowerCase().replaceAll(" ", "-")}-search`}
          size="small"
          type="search"
          label="Find a state, district or candidate"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setLimit(PAGE);
          }}
          className="sm:w-80"
        />
      </div>
      <p className="text-sm text-muted" aria-live="polite">
        Showing {shown.length} of {matching.length} matching races ({races.length} in all)
      </p>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((race) => (
          <li
            key={race.id}
            id={`race-${race.shapeId}`}
            className="scroll-mt-24 rounded-card border border-line bg-surface p-5"
          >
            <RaceDetailCard race={race} />
          </li>
        ))}
      </ul>
      {matching.length > shown.length && (
        <Button
          variant="outlined"
          className="self-center"
          onClick={() => setLimit(limit + PAGE * 2)}
        >
          Show more races
        </Button>
      )}
    </section>
  );
};
