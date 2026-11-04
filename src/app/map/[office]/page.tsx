import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  CHAMBER,
  isMapOffice,
  legendItems,
  MAP_OFFICES,
  OFFICE_TITLE,
  stateStyles,
  type MapOffice,
} from "@/app/map/[office]/map-view.ts";
import { MapLegend } from "@/components/map/MapLegend.tsx";
import { UsMap } from "@/components/map/UsMap.tsx";
import { RaceTable } from "@/components/races/RaceTable.tsx";
import { SeatBar } from "@/components/races/SeatBar.tsx";
import { AutoRefresh } from "@/components/ui/AutoRefresh.tsx";
import { SourceBadge } from "@/components/ui/SourceBadge.tsx";
import { SourceUnavailable } from "@/components/ui/SourceUnavailable.tsx";
import { TabLinks } from "@/components/ui/TabLinks.tsx";
import { ELECTIONS } from "@/lib/elections.ts";
import { STATE_VIEWBOX, stateShapes } from "@/lib/geo/state-shapes.ts";
import { civicRaces } from "@/lib/sources/civicapi/races.ts";

type Params = { office: string };

export const generateStaticParams = () => MAP_OFFICES.map((office) => ({ office }));

export const generateMetadata = async ({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> => {
  const { office } = await params;
  return isMapOffice(office) ? { title: `2026 ${OFFICE_TITLE[office]} map: called races` } : {};
};

const shapes = stateShapes();

const TABS = MAP_OFFICES.map((office) => ({ href: `/map/${office}`, label: OFFICE_TITLE[office] }));

const MapPage = async ({ params }: { params: Promise<Params> }) => {
  const { office } = await params;
  if (!isMapOffice(office)) notFound();
  return <OfficeMap office={office} />;
};

const OfficeMap = async ({ office }: { office: MapOffice }) => {
  const election = ELECTIONS["2026-general"];
  const result = await civicRaces(election.id, office);
  const title = `2026 ${OFFICE_TITLE[office]}: called races`;
  const chamber = CHAMBER[office];

  return (
    <div className="flex flex-col gap-6">
      <AutoRefresh everySeconds={60} />
      <header className="flex flex-col gap-3">
        <TabLinks label="Office" links={TABS} current={`/map/${office}`} />
        <h1 className="text-3xl font-bold tracking-tight text-ink">{title}</h1>
        <p className="max-w-2xl text-muted">
          States are coloured by the party of the winner once a race is called. Grey, hatched states
          are still being counted or haven&apos;t been called. Each call names who made it.
        </p>
      </header>

      {result.ok ? (
        <>
          <SourceBadge source={result.source} asOf={result.asOf} />
          {chamber !== undefined && result.data.seats.length > 0 && (
            <section aria-label="Seats" className="rounded-card border border-line bg-surface p-4">
              <h2 className="mb-2 text-base font-semibold text-ink">
                Seats in the next {OFFICE_TITLE[office]}, so far
              </h2>
              <SeatBar seats={result.data.seats} size={chamber.size} majority={chamber.majority} />
              {office === "senate" && (
                <p className="mt-2 text-sm text-muted">
                  Includes seats not up this year. At 50–50 the vice president breaks ties.
                </p>
              )}
            </section>
          )}
          <section aria-label="Map" className="flex flex-col gap-3">
            <UsMap
              title={title}
              idPrefix={office}
              shapes={shapes}
              viewBox={STATE_VIEWBOX}
              styles={stateStyles(result.data.races)}
              fallback={{ tone: "no-race", label: "No race this year" }}
            />
            <MapLegend items={legendItems(result.data.races)} />
          </section>
          <section aria-labelledby="races-heading" className="flex flex-col gap-3">
            <h2 id="races-heading" className="text-xl font-semibold text-ink">
              Every {OFFICE_TITLE[office]} race
            </h2>
            <RaceTable caption={title} idPrefix={office} races={result.data.races} />
          </section>
        </>
      ) : (
        <SourceUnavailable source={result.source} reason={result.reason} />
      )}
    </div>
  );
};

export default MapPage;
