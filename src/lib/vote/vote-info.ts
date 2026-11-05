import { z } from "zod";

import { stateByPostal, STATES, type StateInfo } from "@/lib/geo/states.ts";
import rawLinkCheck from "@/lib/vote/link-check.json" with { type: "json" };
import rawStateLinks from "@/lib/vote/state-links.json" with { type: "json" };

// Per-state official voting links, kept by hand in state-links.json. Every URL there is an
// address published by the state itself; anything we could not find is left out, so the page
// falls back to the state office or a federal link instead of guessing. `pnpm check:vote-links`
// fetches each URL and records the outcome in link-check.json, which the page shows. Deadlines
// are only ever shown from an entry that names its source and date.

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
  deadlines: z.array(DeadlineSchema),
});

export const StateLinksFileSchema = z.object({ states: z.record(z.string(), StateLinksSchema) });

export type StateLinks = z.infer<typeof StateLinksSchema>;

const FILE = StateLinksFileSchema.parse(rawStateLinks);

const LinkCheckFileSchema = z.object({
  checkedOn: IsoDay,
  results: z.array(
    z.object({
      url: z.string(),
      status: z.number().int().nullable(),
      error: z.string().nullable(),
    }),
  ),
});

type LinkCheckFile = z.infer<typeof LinkCheckFileSchema>;

const LINK_CHECK = LinkCheckFileSchema.parse(rawLinkCheck);

// Every official URL in one state's entry (office, registration, deadline sources).
export const stateUrls = (links: StateLinks): readonly string[] => [
  ...new Set([
    links.officeUrl,
    ...(links.registerUrl === undefined ? [] : [links.registerUrl]),
    ...(links.checkRegistrationUrl === undefined ? [] : [links.checkRegistrationUrl]),
    ...links.deadlines.map((deadline) => deadline.sourceUrl),
  ]),
];

type LinkCheck = { checkedOn: string; unconfirmed: ReadonlySet<string> };

// A link is confirmed only when the recorded check got a 2xx answer for it. A refusal (many state
// sites block automated requests with 403), an error or a missing record all count as unconfirmed.
export const linkCheckFor = (links: StateLinks, record: LinkCheckFile = LINK_CHECK): LinkCheck => {
  const reached = new Set(
    record.results
      .filter((result) => result.status !== null && result.status >= 200 && result.status < 300)
      .map((result) => result.url),
  );
  return {
    checkedOn: record.checkedOn,
    unconfirmed: new Set(stateUrls(links).filter((url) => !reached.has(url))),
  };
};

export const stateLinks = (postal: string): StateLinks | undefined =>
  Object.hasOwn(FILE.states, postal) ? FILE.states[postal] : undefined;

// States and DC in alphabetical order by name: the one stated rule for the picker.
export const voteStates = (): readonly StateInfo[] =>
  STATES.toSorted((a, b) => a.name.localeCompare(b.name));

export const stateFromSlug = (slug: string): StateInfo | undefined =>
  stateByPostal(slug.toUpperCase());

// `note` says when a link stands in for a more specific page Electa doesn't have.
export type OfficialLink = { label: string; url: string; official: string; note?: string };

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

const officeFallback = (state: StateInfo, url: string, what: string): OfficialLink => ({
  ...stateLink(`${state.name} election office (main page)`, url),
  note: `Electa doesn't have a direct ${what} link for ${state.name}, so this is the office's main page.`,
});

// The topics a voter asks about, each with the state's own link when we have one and the federal
// guidance next to it. The state election office is always the final authority.
export const voteTopics = (state: StateInfo, links: StateLinks): readonly VoteTopic[] => {
  const office = stateLink(`${state.name} election office`, links.officeUrl);
  const register =
    links.registerUrl === undefined
      ? officeFallback(state, links.officeUrl, "registration")
      : stateLink(`Register in ${state.name}`, links.registerUrl);
  const check =
    links.checkRegistrationUrl === undefined
      ? officeFallback(state, links.officeUrl, "registration check")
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
