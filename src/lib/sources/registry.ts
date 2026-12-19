import { GOOGLE_CIVIC } from "@/lib/sources/google-civic/source.ts";
import { CIVICAPI } from "@/lib/sources/civicapi/source.ts";
import { CIFTCI_GOVERNOR, CIFTCI_WIKIPEDIA } from "@/lib/sources/ciftci/source.ts";
import { CKS_CANDIDATES } from "@/lib/sources/cks/source.ts";
import { FTE_RAW_POLLS } from "@/lib/sources/fivethirtyeight/source.ts";
import { MEDSL_HOUSE, MEDSL_PRESIDENT, MEDSL_SENATE } from "@/lib/sources/medsl/source.ts";
import { POLYMARKET } from "@/lib/sources/polymarket/source.ts";
import { VOTEHUB } from "@/lib/sources/votehub/source.ts";

// Every external source Electa reads, as shown on /sources. Keep in step with
// docs/DATA-SOURCES.md: a source is added here when its adapter ships.
export type SourceInfo = {
  id: string;
  name: string;
  url: string;
  provides: string;
  attribution: string;
};

export const SOURCES: readonly SourceInfo[] = [
  {
    ...CIVICAPI,
    provides:
      "Live 2026 Senate and House results and race calls. civicAPI makes calls with its own decision desk and aggregates results from state election offices.",
    attribution: "Results and calls from civicAPI (civicapi.org).",
  },
  {
    ...VOTEHUB,
    provides:
      "Polls for 2026 Senate, governor and House races: pollster, sponsors, fieldwork dates, sample, population, each candidate's share and a link to the original release.",
    attribution: "Polling data from VoteHub (votehub.com), licensed CC BY 4.0.",
  },
  {
    ...POLYMARKET,
    provides:
      "Prediction-market prices on /markets for the 2028 presidential election, nominations and control of Congress, and the 2027 governor races. Traders' bets, not polls.",
    attribution:
      "Market data from Polymarket (polymarket.com), with a link to each market and its update time.",
  },
  {
    id: MEDSL_SENATE.id,
    name: MEDSL_SENATE.publisher,
    url: MEDSL_SENATE.url,
    provides: `Past Senate results, 1976–2004, on each seat's history page (${MEDSL_SENATE.title}, version ${MEDSL_SENATE.version}).`,
    attribution: `${MEDSL_SENATE.publisher}, ${MEDSL_SENATE.title}, Harvard Dataverse (${MEDSL_SENATE.licence}).`,
  },
  {
    id: MEDSL_HOUSE.id,
    name: `${MEDSL_HOUSE.publisher}, ${MEDSL_HOUSE.title}`,
    url: MEDSL_HOUSE.url,
    provides: `Past House results, 1976–2004, on each seat's history page (version ${MEDSL_HOUSE.version}). Read from TidyTuesday's CC0 copy of the same file, because Harvard Dataverse asks for a guestbook form before download.`,
    attribution: `${MEDSL_HOUSE.publisher}, ${MEDSL_HOUSE.title}, Harvard Dataverse (${MEDSL_HOUSE.licence}).`,
  },
  {
    id: MEDSL_PRESIDENT.id,
    name: `${MEDSL_PRESIDENT.publisher}, ${MEDSL_PRESIDENT.title}`,
    url: MEDSL_PRESIDENT.url,
    provides: `Past presidential results by state, 1976–2024, on /president (version ${MEDSL_PRESIDENT.version}).`,
    attribution: `${MEDSL_PRESIDENT.publisher}, ${MEDSL_PRESIDENT.title}, Harvard Dataverse (${MEDSL_PRESIDENT.licence}).`,
  },
  {
    id: FTE_RAW_POLLS.id,
    name: `${FTE_RAW_POLLS.publisher}, ${FTE_RAW_POLLS.title}`,
    url: FTE_RAW_POLLS.url,
    provides:
      "Past general-election polls for president, Senate, governor and House, 1998–2022, from the weeks before each Election Day, on /polls/past (archive frozen 2024-01-25).",
    attribution: `Data from FiveThirtyEight, ${FTE_RAW_POLLS.licence.name}, with a link to the licence and a note of Electa's changes.`,
  },
  {
    id: CKS_CANDIDATES.id,
    name: `${CKS_CANDIDATES.publisher}, ${CKS_CANDIDATES.title}`,
    url: CKS_CANDIDATES.url,
    provides: `Past House, Senate and governor results, 2006–2024, with each race's recorded winner (version ${CKS_CANDIDATES.version}).`,
    attribution: `Jeremiah Cha, Shiro Kuriwaki and James M. Snyder, Jr., ${CKS_CANDIDATES.title}, Harvard Dataverse (${CKS_CANDIDATES.licence}).`,
  },
  {
    id: CIFTCI_GOVERNOR.id,
    name: "Elections Archive (Firat Ciftci)",
    url: CIFTCI_GOVERNOR.url,
    provides: `Past governor results, 1976–2005, on each governorship's history page (release ${CIFTCI_GOVERNOR.version}). Each race's figures come from the source the archive names for it: state canvasses and other public records, or English Wikipedia articles.`,
    attribution: `Firat Ciftci, Elections Archive (electionsarchive.com), release ${CIFTCI_GOVERNOR.version}, ${CIFTCI_GOVERNOR.licence}; races the archive read from Wikipedia are credited to Wikipedia (${CIFTCI_WIKIPEDIA.licence}) with a link to the article.`,
  },
  {
    id: "election-calendars",
    name: "Official election calendars",
    url: "https://www.senate.gov/senators/Class_III.htm",
    provides:
      "The 2027 and 2028 contests and their dates on /elections: state election offices' calendars (Kentucky, Louisiana, Mississippi), the Senate's class III list, the Census apportionment, the National Archives electoral vote allocation and federal law for Election Day. Specials not yet published by a state are marked expected and link the news report. The 2028 presidential primary calendar comes from each national party's announcement (the RNC's via news report).",
    attribution:
      "Each contest names its source with the date Electa last checked it; the official source is the authority.",
  },
  {
    id: "us-atlas",
    name: "us-atlas (US Census Bureau boundaries)",
    url: "https://github.com/topojson/us-atlas",
    provides:
      "State boundaries for the maps, from the Census Bureau's cartographic boundary files.",
    attribution: "Map boundaries: US Census Bureau, via us-atlas (ISC licence).",
  },
  {
    id: "state-election-offices",
    name: "State election offices",
    url: "https://www.usa.gov/state-election-office",
    provides:
      "Links to each state's own election office, voter registration and registration check pages on /vote. Electa links to them and doesn't copy their content.",
    attribution:
      "Links go to each state's official site; the date they were checked is shown on each state page.",
  },
  {
    id: "usa-gov",
    name: "USA.gov",
    url: "https://www.usa.gov/voting",
    provides: "Federal guidance on registering, voting by mail and voter ID, linked from /vote.",
    attribution: "Links to USA.gov (US government).",
  },
  {
    id: "nass-can-i-vote",
    name: "Can I Vote (National Association of Secretaries of State)",
    url: "https://www.nass.org/can-I-vote",
    provides: "Official voter lookups for every state, linked from /vote.",
    attribution: "Links to NASS Can I Vote.",
  },
  {
    ...GOOGLE_CIVIC,
    provides:
      "Polling places, early voting sites and drop-off locations for an address, once the key is connected. Addresses aren't stored.",
    attribution: "Polling place data from the Google Civic Information API.",
  },
];
