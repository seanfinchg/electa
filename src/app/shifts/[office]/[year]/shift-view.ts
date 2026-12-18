import { stateByPostal } from "@/lib/geo/states.ts";
import type { HistoryOffice } from "@/lib/history/schema.ts";
import { seatSlug, seatTitle } from "@/lib/history/seat.ts";
import {
  marginText,
  NOT_COMPARED_TEXT,
  shiftText,
  type PartyFlip,
  type SeatShift,
} from "@/lib/history/shift.ts";
import type { LegendItem, ShapeStyle, Tone } from "@/lib/map/style.ts";
import type { Party } from "@/lib/races/types.ts";

// House first, like the results map; the Senate has the longest history.
export const SHIFT_OFFICES = [
  "house",
  "senate",
  "governor",
] as const satisfies readonly HistoryOffice[];

export const isShiftOffice = (value: string): value is HistoryOffice =>
  SHIFT_OFFICES.some((office) => office === value);

export const SHIFT_OFFICE_TITLE: Readonly<Record<HistoryOffice, string>> = {
  house: "House",
  senate: "Senate",
  governor: "Governor",
};

// What each seat is compared with, stated on the page.
export const COMPARED_WITH: Readonly<Record<HistoryOffice, string>> = {
  senate:
    "Each Senate seat is compared with the last regular election for the same seat, six years earlier.",
  governor:
    "Each governorship is compared with the state's previous regular election for governor.",
  house:
    "Each House district is compared with the election two years earlier, only when both were held on the same census's district lines. Some states also redrew lines between censuses, by court order or new law; the source data doesn't record those changes, so those districts are compared as if their lines were unchanged.",
};

// Ten points or more is a large shift; the map shades it in the full party colour.
const LARGE_SHIFT = 10;

export type ShiftBucket = "dem" | "dem-soft" | "rep" | "rep-soft" | "no-change" | "not-compared";

export const shiftBucket = (shift: SeatShift): ShiftBucket => {
  const { comparison } = shift;
  if (comparison.kind === "not-compared") return "not-compared";
  if (Math.abs(comparison.shift) < 0.05) return "no-change";
  if (comparison.shift > 0) return comparison.shift >= LARGE_SHIFT ? "dem" : "dem-soft";
  return comparison.shift <= -LARGE_SHIFT ? "rep" : "rep-soft";
};

// Plain grey for no change, hatched grey for not compared; states with no election this year
// take the map's lighter "no race" fill.
const BUCKET_STYLE: Readonly<Record<ShiftBucket, { tone: Tone; label: string; hatched?: true }>> = {
  dem: { tone: "dem", label: "10+ points toward Democrats" },
  "dem-soft": { tone: "dem-soft", label: "Under 10 points toward Democrats" },
  "no-change": { tone: "uncalled", label: "No change" },
  "rep-soft": { tone: "rep-soft", label: "Under 10 points toward Republicans" },
  rep: { tone: "rep", label: "10+ points toward Republicans" },
  "not-compared": { tone: "uncalled", label: "Not compared", hatched: true },
};

const LEGEND_ORDER: readonly ShiftBucket[] = [
  "dem",
  "dem-soft",
  "no-change",
  "rep-soft",
  "rep",
  "not-compared",
];

export const shiftLegend = (shifts: readonly SeatShift[]): LegendItem[] => {
  const buckets = shifts.map(shiftBucket);
  return LEGEND_ORDER.flatMap((bucket) => {
    const count = buckets.filter((each) => each === bucket).length;
    if (count === 0) return [];
    const { tone, label, hatched } = BUCKET_STYLE[bucket];
    return [{ tone, label, count, ...(hatched === undefined ? {} : { hatched }) }];
  });
};

// One sentence a screen reader hears for the seat, also shown when hovering on the map.
export const shiftLabel = (shift: SeatShift, office: HistoryOffice): string => {
  const name = office === "house" ? shift.seat : (stateByPostal(shift.seat)?.name ?? shift.seat);
  const { comparison, previous } = shift;
  if (comparison.kind === "not-compared")
    return `${name}: not compared. ${NOT_COMPARED_TEXT[comparison.reason]}.`;
  return `${name}: ${shiftText(comparison.shift)}, from ${marginText(comparison.fromMargin)} in ${previous?.year ?? "the last election"} to ${marginText(comparison.toMargin)}.`;
};

// A map style per state (statewide offices only), linking to the seat's history.
export const shiftShapeStyles = (
  shifts: readonly SeatShift[],
  office: HistoryOffice,
): Record<string, ShapeStyle & { href: string }> =>
  Object.fromEntries(
    shifts.map((shift) => {
      const { tone, hatched } = BUCKET_STYLE[shiftBucket(shift)];
      return [
        shift.seat,
        {
          tone,
          label: shiftLabel(shift, office),
          href: historyLink(office, shift.seat),
          ...(hatched === undefined ? {} : { pattern: "hatch" as const }),
        },
      ];
    }),
  );

export const historyLink = (office: HistoryOffice, seat: string): string =>
  `/races/history/${seatSlug(office, seat)}`;

export const seatName = (office: HistoryOffice, seat: string): string => {
  if (office !== "house") return stateByPostal(seat)?.name ?? seat;
  return seatTitle({ office, state: seat.slice(0, 2), seat });
};

// The table's two margin cells: the last election's (with its year) and this one's. A dash
// where there is nothing to show.
export const rowMargins = (shift: SeatShift): { last: string; current: string } => {
  const { comparison, previous } = shift;
  if (comparison.kind === "compared") {
    const year = previous === undefined ? "" : ` (${previous.year})`;
    return {
      last: `${marginText(comparison.fromMargin)}${year}`,
      current: marginText(comparison.toMargin),
    };
  }
  return {
    last: "–",
    current: comparison.currentMargin === undefined ? "–" : marginText(comparison.currentMargin),
  };
};

// The summary's last sentence, about the median seat.
export const medianSentence = (medianShift: number | undefined): string => {
  if (medianShift === undefined) return "";
  const text = shiftText(medianShift);
  return text === "No change"
    ? " The middle seat didn't change."
    : ` The middle seat shifted ${text}.`;
};

// The table's order: states by name for statewide offices (postal codes sort Missouri before
// Mississippi), districts by state and number for the House.
export const tableOrder = (shifts: readonly SeatShift[], office: HistoryOffice): SeatShift[] =>
  office === "house"
    ? [...shifts]
    : shifts.toSorted((a, b) => seatName(office, a.seat).localeCompare(seatName(office, b.seat)));

const PARTY_NAME: Readonly<Record<Party, string>> = {
  democratic: "Democratic",
  republican: "Republican",
  independent: "independent",
  other: "other party",
};

// "2 seats changed party: 2 from Democratic to Republican." Directions with the most seats first,
// then alphabetical, so neither party is always listed first.
export const flipSummary = (flips: readonly PartyFlip[]): string => {
  if (flips.length === 0) return "No seat changed party.";
  const counts = new Map<string, number>();
  for (const flip of flips) {
    const key = `from ${PARTY_NAME[flip.from]} to ${PARTY_NAME[flip.to]}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const parts = [...counts.entries()]
    .toSorted(([a, x], [b, y]) => y - x || a.localeCompare(b))
    .map(([direction, count]) => `${count} ${direction}`);
  return `${flips.length} ${flips.length === 1 ? "seat" : "seats"} changed party: ${parts.join(", ")}.`;
};

// "Arizona: Republican to Democratic (previous election 2014)".
export const flipLabel = (flip: PartyFlip, office: HistoryOffice): string =>
  `${seatName(office, flip.seat)}: ${PARTY_NAME[flip.from]} to ${PARTY_NAME[flip.to]} (previous election ${flip.previousYear})`;

// Statewide flips by state name; House flips stay in state and district order.
export const orderFlips = (flips: readonly PartyFlip[], office: HistoryOffice): PartyFlip[] =>
  office === "house"
    ? [...flips]
    : flips.toSorted((a, b) => seatName(office, a.seat).localeCompare(seatName(office, b.seat)));
