import type { Party, SeatCount } from "@/lib/races/types.ts";

export type Segment = {
  key: string;
  label: string;
  seats: number;
  x: number;
  width: number;
  fillClass: string;
};

const FILL: Readonly<Record<Party, string>> = {
  democratic: "fill-dem",
  republican: "fill-rep",
  independent: "fill-ind",
  other: "fill-ind",
};

const ORDER: Readonly<Record<Party, number>> = {
  democratic: 0,
  independent: 1,
  other: 2,
  republican: 4,
};
const order = (party: Party) => ORDER[party];

// Democrats from the left, Republicans from the right, everyone else and the undecided seats in
// the middle: the usual chamber layout, on a 1000-unit-wide bar.
export const seatSegments = (seats: readonly SeatCount[], size: number): Segment[] => {
  const known = seats
    .filter((row) => row.seats > 0)
    .toSorted((a, b) => order(a.party) - order(b.party));
  const held = known.reduce((sum, row) => sum + row.seats, 0);
  const undecided = Math.max(size - held, 0);
  const rows = [
    ...known
      .filter((row) => row.party !== "republican")
      .map((row) => ({ ...row, fillClass: FILL[row.party] })),
    ...(undecided > 0
      ? [
          {
            party: "other" as const,
            label: "Undecided",
            seats: undecided,
            fillClass: "fill-uncalled",
          },
        ]
      : []),
    ...known
      .filter((row) => row.party === "republican")
      .map((row) => ({ ...row, fillClass: FILL[row.party] })),
  ];
  let x = 0;
  return rows.map((row) => {
    const width = (row.seats / size) * 1000;
    const segment = {
      key: row.label,
      label: row.label,
      seats: row.seats,
      x,
      width,
      fillClass: row.fillClass,
    };
    x += width;
    return segment;
  });
};
