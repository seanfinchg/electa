import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  COMPARED_WITH,
  flipLabel,
  flipSummary,
  historyLink,
  isShiftOffice,
  medianSentence,
  orderFlips,
  rowMargins,
  seatName,
  SHIFT_OFFICE_TITLE,
  SHIFT_OFFICES,
  shiftLegend,
  shiftShapeStyles,
  tableOrder,
} from "@/app/shifts/[office]/[year]/shift-view.ts";
import { HistoryUnavailable } from "@/app/shifts/HistoryUnavailable.tsx";
import { LinkedStateMap } from "@/components/map/LinkedStateMap.tsx";
import { DatasetCredit } from "@/components/ui/DatasetCredit.tsx";
import { TabLinks } from "@/components/ui/TabLinks.tsx";
import { stateShapes } from "@/lib/geo/state-shapes.ts";
import { officeHistory } from "@/lib/history/load.ts";
import type { HistoryOffice } from "@/lib/history/schema.ts";
import {
  NOT_COMPARED_TEXT,
  officeShifts,
  partyFlips,
  shiftText,
  shiftYears,
  summarizeShifts,
  type SeatShift,
} from "@/lib/history/shift.ts";
import { sourcesOf } from "@/lib/history/sources.ts";

type Params = { office: string; year: string };

// Every office and year with a comparison is built ahead of time; the history files only change
// with a rebuild.
export const generateStaticParams = async (): Promise<Params[]> => {
  const offices = await Promise.all(
    SHIFT_OFFICES.map(async (office) => ({ office, history: await officeHistory(office) })),
  );
  return offices.flatMap(({ office, history }) =>
    history.ok
      ? shiftYears(history.seats, office).map((year) => ({ office, year: String(year) }))
      : [],
  );
};

const parseYear = (value: string): number | undefined =>
  /^\d{4}$/.test(value) ? Number(value) : undefined;

export const generateMetadata = async ({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> => {
  const { office, year } = await params;
  return isShiftOffice(office) && parseYear(year) !== undefined
    ? {
        title: `How ${SHIFT_OFFICE_TITLE[office]} races shifted in ${year}`,
        alternates: { canonical: `/shifts/${office}/${year}` },
      }
    : {};
};

const STATE_SHAPES = stateShapes();

const TABS = SHIFT_OFFICES.map((office) => ({
  href: `/shifts/${office}`,
  label: SHIFT_OFFICE_TITLE[office],
}));

const ShiftPage = async ({ params }: { params: Promise<Params> }) => {
  const { office, year: yearText } = await params;
  const year = parseYear(yearText);
  if (!isShiftOffice(office) || year === undefined) notFound();
  return <OfficeShifts office={office} year={year} />;
};

const OfficeShifts = async ({ office, year }: { office: HistoryOffice; year: number }) => {
  const history = await officeHistory(office);
  if (!history.ok) return <HistoryUnavailable office={office} reason={history.reason} />;
  const years = shiftYears(history.seats, office);
  if (!years.includes(year)) notFound();
  const shifts = officeShifts(history.seats, office, year);
  const summary = summarizeShifts(shifts);
  const flips = partyFlips(shifts);
  const title = `How ${SHIFT_OFFICE_TITLE[office]} races shifted in ${year}`;
  const used = shifts.flatMap((shift) =>
    shift.previous === undefined ? [shift.current] : [shift.current, shift.previous],
  );

  return (
    <div className="flex flex-col gap-6">
      <header className="flex max-w-3xl flex-col gap-3">
        <TabLinks label="Office" links={TABS} current={`/shifts/${office}`} />
        <p className="kicker text-muted">Shifts</p>
        <h1 className="text-3xl font-bold tracking-tight text-ink">{title}</h1>
        <p className="text-muted">
          A seat&apos;s margin is the leading Democrat&apos;s share of all votes minus the leading
          Republican&apos;s, in points. Its shift is the change in that margin since the last
          election for the seat. {COMPARED_WITH[office]} Specials and runoffs aren&apos;t compared.
        </p>
        <DatasetCredit sources={sourcesOf(used)} />
      </header>

      <nav aria-label="Election year">
        <ul className="flex flex-wrap gap-2">
          {years.map((each) => (
            <li key={each}>
              <Link
                href={`/shifts/${office}/${each}`}
                aria-current={each === year ? "page" : undefined}
                className={`flex min-h-11 items-center rounded-control border px-3 tabular-nums ${each === year ? "border-ink bg-accent-soft font-semibold text-ink" : "border-line bg-surface text-muted hover:text-ink"}`}
              >
                {each}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-label="Summary" className="rounded-card border border-line bg-surface p-4">
        <p className="text-ink">
          Of {summary.compared} {summary.compared === 1 ? "seat" : "seats"} compared,{" "}
          {summary.towardDemocrats} shifted toward Democrats and {summary.towardRepublicans} toward
          Republicans.
          {medianSentence(summary.medianShift)}
        </p>
        <p className="mt-1 text-sm text-muted">
          The middle seat is the median of the compared seats, each counted once, not weighted by
          votes.
        </p>
      </section>

      <section aria-labelledby="flips-heading" className="flex flex-col gap-2">
        <h2 id="flips-heading" className="text-xl font-semibold text-ink">
          Seats that changed party
        </h2>
        <p className="text-ink">{flipSummary(flips)}</p>
        <p className="text-sm text-muted">
          The winner&apos;s party against the seat&apos;s previous regular election, compared the
          same way as the shifts. In order of {office === "house" ? "district" : "state"}.
        </p>
        {flips.length > 0 && (
          <ul className="flex flex-col gap-1 text-sm">
            {orderFlips(flips, office).map((flip) => (
              <li key={flip.seat}>
                <Link
                  href={historyLink(office, flip.seat)}
                  className="flex min-h-11 items-center text-accent underline underline-offset-2"
                >
                  {flipLabel(flip, office)}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {office === "house" ? (
        <p className="max-w-3xl text-sm text-muted">
          No map for past House elections: Electa&apos;s district map shows the 2026 lines, which
          differ from the lines these elections were held on.
        </p>
      ) : (
        <LinkedStateMap
          title={title}
          shapes={STATE_SHAPES}
          styles={shiftShapeStyles(shifts, office)}
          fallback={{ tone: "no-race", label: "no regular election this year" }}
          legend={shiftLegend(shifts)}
        />
      )}

      <ShiftTable office={office} year={year} shifts={shifts} />
    </div>
  );
};

const ShiftTable = ({
  office,
  year,
  shifts,
}: {
  office: HistoryOffice;
  year: number;
  shifts: readonly SeatShift[];
}) => (
  <section aria-labelledby="shift-table-heading" className="flex flex-col gap-3">
    <h2 id="shift-table-heading" className="text-xl font-semibold text-ink">
      Every {SHIFT_OFFICE_TITLE[office]} race in {year}
    </h2>
    <p className="text-sm text-muted">
      In order of {office === "house" ? "state and district" : "state"}. D+ and R+ are the leading
      party&apos;s margin in points.
    </p>
    <div className="overflow-x-auto rounded-card border border-line bg-surface">
      <table className="w-full min-w-xl text-start text-sm">
        <thead className="border-b border-line text-muted">
          <tr>
            <th scope="col" className="p-3 text-start font-medium">
              {office === "house" ? "District" : "State"}
            </th>
            <th scope="col" className="p-3 text-end font-medium">
              Last election
            </th>
            <th scope="col" className="p-3 text-end font-medium">
              {year}
            </th>
            <th scope="col" className="p-3 text-start font-medium">
              Shift
            </th>
          </tr>
        </thead>
        <tbody>
          {tableOrder(shifts, office).map((shift) => (
            <ShiftRow key={shift.seat} office={office} shift={shift} />
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

const ShiftRow = ({ office, shift }: { office: HistoryOffice; shift: SeatShift }) => {
  const { comparison } = shift;
  const margins = rowMargins(shift);
  return (
    <tr className="border-b border-line last:border-b-0">
      <th scope="row" className="p-3 text-start font-normal">
        <Link
          href={historyLink(office, shift.seat)}
          className="text-accent underline underline-offset-2"
        >
          {office === "house" ? shift.seat : seatName(office, shift.seat)}
        </Link>
      </th>
      <td className="p-3 text-end whitespace-nowrap tabular-nums text-ink">{margins.last}</td>
      <td className="p-3 text-end whitespace-nowrap tabular-nums text-ink">{margins.current}</td>
      <td className="p-3 text-ink">
        {comparison.kind === "compared" ? (
          shiftText(comparison.shift)
        ) : (
          <span className="text-muted">Not compared: {NOT_COMPARED_TEXT[comparison.reason]}</span>
        )}
      </td>
    </tr>
  );
};

export default ShiftPage;
