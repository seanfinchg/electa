import Link from "next/link";

import type { StateInfo } from "@/lib/geo/states.ts";

// A grid of states, each a link built from its lowercase postal code ("/vote/pa", "/states/pa").
export const StateLinkGrid = ({
  label,
  states,
  basePath,
}: {
  label: string;
  states: readonly StateInfo[];
  // "/vote" → "/vote/pa"
  basePath: string;
}) => (
  <nav aria-label={label}>
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {states.map((state) => (
        <li key={state.postal}>
          <Link
            href={`${basePath}/${state.postal.toLowerCase()}`}
            className="flex min-h-11 items-center justify-between rounded-card border border-line bg-surface px-4 py-2 text-ink hover:bg-surface-2"
          >
            <span>{state.name}</span>
            <span className="text-sm text-muted">{state.postal}</span>
          </Link>
        </li>
      ))}
    </ul>
  </nav>
);
