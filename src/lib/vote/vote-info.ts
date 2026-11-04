import { z } from "zod";

import { stateByPostal, STATES, type StateInfo } from "@/lib/geo/states.ts";
import rawStateLinks from "@/lib/vote/state-links.json" with { type: "json" };

// Per-state official voting links, kept by hand in state-links.json. Every URL there is an
// address published by the state itself and was fetched on `verifiedOn`; anything we could not
// confirm is left out, so the page falls back to a federal or state-office link instead of
// guessing. Deadlines are only ever shown from an entry that names its source and date.

const Url = z.url({ protocol: /^https$/ });
const IsoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const DeadlineSchema = z.object({
  kind: z.enum(["register", "mail-ballot-request", "mail-ballot-return"]),
  election: z.string().min(1),
  // Deadlines come in many shapes ("received by" vs "postmarked by"), so the source's own wording
  // is kept instead of a parsed date.
  text: z.string().min(1),
  sourceName: z.string().min(1),
  sourceUrl: Url,
  asOf: IsoDay,
});

const StateLinksSchema = z.object({
  officeUrl: Url,
  registerUrl: Url.optional(),
  checkRegistrationUrl: Url.optional(),
  verifiedOn: IsoDay,
  deadlines: z.array(DeadlineSchema),
});

export const StateLinksFileSchema = z.object({ states: z.record(z.string(), StateLinksSchema) });

export type StateLinks = z.infer<typeof StateLinksSchema>;

const FILE = StateLinksFileSchema.parse(rawStateLinks);

export const stateLinks = (postal: string): StateLinks | undefined =>
  Object.hasOwn(FILE.states, postal) ? FILE.states[postal] : undefined;

// States and DC in alphabetical order by name: the one stated rule for the picker.
export const voteStates = (): readonly StateInfo[] =>
  STATES.toSorted((a, b) => a.name.localeCompare(b.name));

export const stateFromSlug = (slug: string): StateInfo | undefined =>
  stateByPostal(slug.toUpperCase());

export type OfficialLink = { label: string; url: string; official: string };

export type VoteTopic = {
  id: "office" | "register" | "check" | "mail" | "polling" | "id";
  title: string;
  summary: string;
  links: readonly OfficialLink[];
};

const USA_GOV = "USA.gov (US government)";
const NASS = "National Association of Secretaries of State";

const FEDERAL = {
  register: {
    label: "How to register to vote (USA.gov)",
    url: "https://www.usa.gov/voter-registration",
    official: USA_GOV,
  },
  mail: {
    label: "Voting by mail and early voting (USA.gov)",
    url: "https://www.usa.gov/absentee-voting",
    official: USA_GOV,
  },
  id: {
    label: "Voter ID rules (USA.gov)",
    url: "https://www.usa.gov/voter-id",
    official: USA_GOV,
  },
  lookups: {
    label: "Official voter lookups for every state (Can I Vote)",
    url: "https://www.nass.org/can-I-vote",
    official: NASS,
  },
} as const satisfies Record<string, OfficialLink>;

const hostOf = (url: string): string => new URL(url).hostname.replace(/^www\./, "");

const stateLink = (label: string, url: string): OfficialLink => ({
  label,
  url,
  official: hostOf(url),
});

// The topics a voter asks about, each with the state's own link when we have one and the federal
// guidance next to it. The state election office is always the final authority.
export const voteTopics = (state: StateInfo, links: StateLinks): readonly VoteTopic[] => {
  const office = stateLink(`${state.name} election office`, links.officeUrl);
  const register =
    links.registerUrl === undefined
      ? office
      : stateLink(`Register in ${state.name}`, links.registerUrl);
  const check =
    links.checkRegistrationUrl === undefined
      ? office
      : stateLink(`Check your registration in ${state.name}`, links.checkRegistrationUrl);
  return [
    {
      id: "office",
      title: "State election office",
      summary: "The official source for rules, dates and your ballot.",
      links: [office],
    },
    {
      id: "register",
      title: "Register to vote",
      summary: "Register or update your registration.",
      links: [register, FEDERAL.register],
    },
    {
      id: "check",
      title: "Check your registration",
      summary: "Confirm you are registered at your current address.",
      links: [check, FEDERAL.lookups],
    },
    {
      id: "mail",
      title: "Mail ballot and early voting",
      summary: "Rules for requesting a mail ballot and voting early differ by state.",
      links: [office, FEDERAL.mail],
    },
    {
      id: "polling",
      title: "Find your polling place",
      summary: "Your polling place depends on your address.",
      links: [FEDERAL.lookups, office],
    },
    {
      id: "id",
      title: "ID rules",
      summary: "Whether and which ID you need at the polls differs by state.",
      links: [office, FEDERAL.id],
    },
  ];
};
