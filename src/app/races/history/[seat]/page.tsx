import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SeatSectionView, type PollLink } from "@/app/races/history/[seat]/SeatSectionView.tsx";
import { RaceLinks } from "@/components/races/RaceLinks.tsx";
import { DatasetCredit } from "@/components/ui/DatasetCredit.tsx";
import { SourceUnavailable } from "@/components/ui/SourceUnavailable.tsx";
import { stateByPostal } from "@/lib/geo/states.ts";
import { officeHistory, seatHistory } from "@/lib/history/load.ts";
import { resultHeading } from "@/lib/history/past-result.ts";
import { HISTORY_OFFICES } from "@/lib/history/schema.ts";
import {
  parseSeatSlug,
  seatSections,
  type PastResult,
  seatSlug,
  seatTitle,
  type SeatRef,
} from "@/lib/history/seat.ts";
import { OLDEST_SOURCE, sourcesOf } from "@/lib/history/sources.ts";
import { pastPollRacesAt } from "@/lib/past-polls/load.ts";
import { pastRaceHref, racesForElection } from "@/lib/past-polls/view.ts";

type Params = { seat: string };

// Every seat in the dataset is built ahead of time; the files only change with a rebuild.
export const generateStaticParams = async (): Promise<Params[]> => {
  const offices = await Promise.all(
    HISTORY_OFFICES.map(async (office) => ({ office, history: await officeHistory(office) })),
  );
  return offices.flatMap(({ office, history }) =>
    history.ok ? Object.keys(history.seats).map((seat) => ({ seat: seatSlug(office, seat) })) : [],
  );
};

export const generateMetadata = async ({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> => {
  const { seat } = await params;
  const ref = parseSeatSlug(seat);
  return ref === undefined
    ? {}
    : {
        title: `${seatTitle(ref)}: past results`,
        alternates: { canonical: `/races/history/${seat}` },
      };
};

const INTRO: Readonly<Record<SeatRef["office"], string>> = {
  senate:
    "Each state has two Senate seats, in different classes elected in different years, so each class is listed on its own.",
  governor: "Every election for governor in the dataset, newest first.",
  house:
    "House district lines are redrawn after every census, so the same district number covers a different area in each section below. States sometimes redraw between censuses too, by court order or new law; the source data doesn't record those changes, so they aren't marked.",
};

const SHIFTS_NOUN: Readonly<Record<SeatRef["office"], string>> = {
  senate: "Senate",
  governor: "governor",
  house: "House",
};

const SeatHistoryPage = async ({ params }: { params: Promise<Params> }) => {
  const ref = parseSeatSlug((await params).seat);
  if (ref === undefined) notFound();
  return <SeatHistory seatRef={ref} />;
};

const SeatHistory = async ({ seatRef }: { seatRef: SeatRef }) => {
  const history = await seatHistory(seatRef.office, seatRef.seat);
  const title = seatTitle(seatRef);
  if (!history.ok) {
    const source = OLDEST_SOURCE[seatRef.office];
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-3xl font-bold tracking-tight text-ink">{title}</h1>
        <SourceUnavailable
          source={{ id: source.id, name: source.publisher, url: source.url }}
          reason={history.reason === "schema" ? "schema" : "not-configured"}
        />
      </div>
    );
  }
  const { results } = history;
  if (results.length === 0) notFound();
  const sections = seatSections(seatRef.office, results);
  const seatRaces = await pastPollRacesAt(
    `/races/history/${seatSlug(seatRef.office, seatRef.seat)}`,
  );
  const pollsFor = (result: PastResult): readonly PollLink[] =>
    racesForElection(seatRaces, result).map((race) => ({
      href: pastRaceHref(race),
      label: `Polls before the ${resultHeading(result)} election`,
    }));
  return (
    <div className="flex flex-col gap-6">
      <header className="flex max-w-3xl flex-col gap-2">
        <Link
          href={`/map/${seatRef.office}`}
          className="flex min-h-11 w-fit items-center text-sm text-accent underline underline-offset-2"
        >
          All 2026 {SHIFTS_NOUN[seatRef.office]} races
        </Link>
        <p className="kicker text-muted">Past results</p>
        <h1 className="text-3xl font-bold tracking-tight text-ink">{title}</h1>
        <p className="text-muted">{INTRO[seatRef.office]}</p>
        <p className="text-sm text-muted">
          General elections, specials and runoffs. Winners come from the source; for Senate and
          House races before 2006, and New Hampshire&apos;s governor races of 2000 and 2002, they
          are the candidate with the most votes in the source&apos;s count. House specials before
          2006 aren&apos;t in the source, and Louisiana&apos;s governor runoffs before 2006
          aren&apos;t either. Candidates under 1% of the vote are summed into &quot;other
          candidates&quot;.
        </p>
        <DatasetCredit sources={sourcesOf(results)} />
        <RaceLinks
          label="More on this seat"
          links={[
            {
              href: `/states/${seatRef.state.toLowerCase()}`,
              label: `Every seat in ${stateByPostal(seatRef.state)?.name ?? seatRef.state}`,
            },
            {
              href: `/shifts/${seatRef.office}`,
              label: `How every ${SHIFTS_NOUN[seatRef.office]} seat shifted, election by election`,
            },
          ]}
        />
      </header>
      {sections.map((section, index) => (
        <SeatSectionView
          key={section.id}
          section={section}
          pollsFor={pollsFor}
          {...(seatRef.office === "house" && index > 0
            ? { breakLabel: "District lines changed" }
            : {})}
        />
      ))}
    </div>
  );
};

export default SeatHistoryPage;
