import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  CHAMBER,
  detailsByShape,
  isMapOffice,
  legendItems,
  MAP_OFFICES,
  OFFICE_TITLE,
  shapeStyles,
  stateList,
  type MapOffice,
} from "@/app/map/[office]/map-view.ts";
import { HouseMap } from "@/components/map/HouseMap.tsx";
import { ResultsMap } from "@/components/map/ResultsMap.tsx";
import { RaceList } from "@/components/races/RaceList.tsx";
import { SeatBar } from "@/components/races/SeatBar.tsx";
import { AutoRefresh } from "@/components/ui/AutoRefresh.tsx";
import { SourceBadge } from "@/components/ui/SourceBadge.tsx";
import { SourceUnavailable } from "@/components/ui/SourceUnavailable.tsx";
import { TabLinks } from "@/components/ui/TabLinks.tsx";
import { ELECTIONS } from "@/lib/elections.ts";
import { districtName } from "@/lib/geo/district-shapes.ts";
import { stateShapes } from "@/lib/geo/state-shapes.ts";
import { shapeIdFor, toDetail } from "@/lib/races/race-detail.ts";
import { civicRaces } from "@/lib/sources/civicapi/races.ts";

type Params = { office: string };

export const generateStaticParams = () => MAP_OFFICES.map((office) => ({ office }));

export const generateMetadata = async ({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> => {
  const { office } = await params;
  return isMapOffice(office)
    ? {
        title: `2026 ${OFFICE_TITLE[office]} results map`,
        alternates: { canonical: `/map/${office}` },
      }
    : {};
};

const STATE_SHAPES = stateShapes();

const TABS = MAP_OFFICES.map((office) => ({ href: `/map/${office}`, label: OFFICE_TITLE[office] }));

const MapPage = async ({ params }: { params: Promise<Params> }) => {
  const { office } = await params;
  if (!isMapOffice(office)) notFound();
  return <OfficeMap office={office} />;
};

const OfficeMap = async ({ office }: { office: MapOffice }) => {
  const election = ELECTIONS["2026-general"];
  const result = await civicRaces(election.id, office);
  const title = `2026 ${OFFICE_TITLE[office]} results`;
  const chamber = CHAMBER[office];
  const isHouse = office === "house";

  return (
    <div className="flex flex-col gap-6">
      <AutoRefresh everySeconds={60} />
      <header className="flex flex-col gap-3">
        <TabLinks label="Office" links={TABS} current={`/map/${office}`} />
        <h1 className="text-3xl font-bold tracking-tight text-ink">{title}</h1>
        <p className="max-w-3xl text-muted">
          {isHouse ? "Districts" : "States"} turn the winner&apos;s colour once a race is called.
          Hatched grey means votes are still being counted and no call has been made. Every call
          names who made it.
        </p>
      </header>

      {result.ok ? (
        <>
          <SourceBadge source={result.source} asOf={result.asOf} />
          {result.data.seats.length > 0 && (
            <section aria-label="Seats" className="rounded-card border border-line bg-surface p-4">
              <h2 className="mb-2 text-base font-semibold text-ink">
                {office === "governor"
                  ? "Governors after this election, so far"
                  : `Seats in the next ${chamber.noun}, so far`}
              </h2>
              <SeatBar
                seats={result.data.seats}
                size={chamber.size}
                {...(chamber.majority === undefined ? {} : { majority: chamber.majority })}
              />
              {office !== "house" && (
                <p className="mt-2 text-sm text-muted">
                  Includes {office === "senate" ? "seats" : "governors"} not up this year.
                  {office === "senate" ? " At 50–50 the vice president breaks ties." : ""}
                </p>
              )}
            </section>
          )}
          {isHouse ? (
            <HouseMap
              title={title}
              styles={shapeStyles(
                result.data.races,
                result.data.races.map((race) => ({
                  id: shapeIdFor(race),
                  name: districtName(shapeIdFor(race)),
                })),
              )}
              fallback={{ tone: "uncalled", label: "No results reported yet" }}
              races={detailsByShape(result.data.races)}
              legend={legendItems(result.data.races, office)}
              listId="races-heading"
            />
          ) : (
            <ResultsMap
              title={title}
              shapes={STATE_SHAPES}
              styles={shapeStyles(result.data.races, stateList())}
              fallback={{ tone: "no-race", label: "No race this year" }}
              races={detailsByShape(result.data.races)}
              legend={legendItems(result.data.races, office)}
              listId="races-heading"
            />
          )}
          <section aria-labelledby="races-heading" className="flex flex-col gap-3">
            <h2 id="races-heading" tabIndex={-1} className="text-xl font-semibold text-ink">
              Every {OFFICE_TITLE[office]} race
            </h2>
            <RaceList
              label={`${OFFICE_TITLE[office]} races`}
              races={result.data.races.map(toDetail)}
            />
          </section>
        </>
      ) : (
        <SourceUnavailable source={result.source} reason={result.reason} />
      )}
    </div>
  );
};

export default MapPage;
