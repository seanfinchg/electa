import { OFFICE_TITLE, type MapOffice } from "@/app/map/[office]/map-view.ts";
import type { PollRace } from "@/lib/polls/group.ts";

// Text and links shared by the poll pages.

export const pollsHref = (office: MapOffice): string => `/polls/${office}`;
export const raceHref = (office: MapOffice, race: Pick<PollRace, "slug">): string =>
  `/polls/${office}/${race.slug}`;

export const officePollsTitle = (office: MapOffice): string => `2026 ${OFFICE_TITLE[office]} polls`;

// "Michigan Senate polls", "Georgia governor polls", "Pennsylvania's 7th District polls" (a
// district is already a House seat).
const OFFICE_IN_TITLE: Readonly<Record<MapOffice, string>> = {
  house: "",
  senate: " Senate",
  governor: " governor",
};

export const racePageTitle = (office: MapOffice, race: Pick<PollRace, "title">): string =>
  `${race.title}${OFFICE_IN_TITLE[office]} polls`;

export const pollCount = (count: number): string => (count === 1 ? "1 poll" : `${count} polls`);
