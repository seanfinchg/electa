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

const BAR_WIDTH = 1000;

const heldSeats = (seats: readonly SeatCount[]) =>
  seats.reduce((sum, row) => sum + Math.max(row.seats, 0), 0);

// Units per seat. If the source's counts add up to more than the chamber (a data error), the bar
// is scaled to the counts so it never runs past its end.
const unitsPerSeat = (seats: readonly SeatCount[], size: number) =>
  BAR_WIDTH / Math.max(size, heldSeats(seats), 1);

// Where the majority line sits, on the same scale as the segments.
export const majorityLineX = (seats: readonly SeatCount[], size: number, majority: number) =>
  majority * unitsPerSeat(seats, size);

// React keys from labels, numbered when the source repeats a label.
export const uniqueKeys = (labels: readonly string[]): string[] => {
  const seen = new Map<string, number>();
  return labels.map((label) => {
    const count = (seen.get(label) ?? 0) + 1;
    seen.set(label, count);
    return count === 1 ? label : `${label}-${count}`;
  });
};

// Democrats from the left, Republicans from the right, everyone else and the undecided seats in
// the middle: the usual chamber layout, on a 1000-unit-wide bar.
export const seatSegments = (seats: readonly SeatCount[], size: number): Segment[] => {
  const known = seats
    .filter((row) => row.seats > 0)
    .toSorted((a, b) => order(a.party) - order(b.party));
  const undecided = Math.max(size - heldSeats(known), 0);
  const scale = unitsPerSeat(seats, size);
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
  const keys = uniqueKeys(rows.map((row) => row.label));
  let x = 0;
  return rows.map((row, index) => {
    const width = row.seats * scale;
    const segment = {
      key: keys[index] ?? row.label,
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
