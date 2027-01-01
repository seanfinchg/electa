import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CountHistory } from "@/components/races/CountHistory.tsx";
import type { CountPoint } from "@/lib/results-history/series.ts";

// Synthetic updates for two candidates; no real race.
const points: CountPoint[] = [
  {
    asOf: "2026-11-04T02:00:00Z",
    counted: 1000,
    shares: [
      { name: "Candidate A", party: "democratic", percent: 52 },
      { name: "Candidate B", party: "republican", percent: 48 },
    ],
  },
  {
    asOf: "2026-11-04T03:00:00Z",
    counted: 2000,
    shares: [
      { name: "Candidate A", party: "democratic", percent: 49 },
      { name: "Candidate B", party: "republican", percent: 51 },
    ],
  },
];

describe("CountHistory", () => {
  it("lays the two charts in one shrinkable column on phones and two from lg", () => {
    // An implicit grid column grows to the charts' 600-unit width and scrolls a 390px phone
    // sideways; an explicit single column can shrink with the screen.
    const html = renderToStaticMarkup(
      <CountHistory points={points} changes={[]} source="civicAPI" />,
    );
    expect(html).toContain('class="grid grid-cols-1 gap-6 lg:grid-cols-2"');
  });
});
