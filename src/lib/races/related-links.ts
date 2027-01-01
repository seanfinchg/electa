import { raceSlug } from "@/lib/polls/group.ts";
import type { Office, RaceKey } from "@/lib/races/types.ts";

// Where a seat's page links to for its other views. Pure, so both pages agree and it is tested.

export type RelatedLink = { href: string; label: string };

const OFFICE_NOUN: Readonly<Record<Office, string>> = {
  senate: "Senate",
  governor: "governor",
  house: "House",
};

// The race's own polls page when the poll source has polls for it; otherwise every poll for the
// office, so the link never leads to a "not found" page. `polled` is undefined when the poll
// source couldn't be read.
export const racePollsLink = (
  key: RaceKey,
  polled: readonly RaceKey[] | undefined,
): RelatedLink => {
  const slug = raceSlug(key);
  const hasPolls = polled?.some((race) => race.office === key.office && raceSlug(race) === slug);
  return hasPolls === true
    ? { href: `/polls/${key.office}/${slug}`, label: "Polls for this race" }
    : { href: `/polls/${key.office}`, label: `All 2026 ${OFFICE_NOUN[key.office]} polls` };
};
