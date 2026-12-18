// Where each fact on the election calendar comes from. Electa owns none of these dates or seat
// lists: each is copied by hand from the source named here and re-checked on the date given,
// which is the "as of" shown beside it (E-35; like the vote links, DECISIONS D-28).

export type ScheduleSourceId =
  | "us-code-election-day"
  | "senate-class-3"
  | "cks-governor-2024"
  | "census-apportionment-2020"
  | "archives-electoral-allocation"
  | "ky-board-of-elections-2027"
  | "la-ethics-2027"
  | "ms-sos-2026-2027"
  | "mpr-mn-senate-2027"
  | "rollcall-tn-senate-2028";

export type ScheduleSource = {
  id: ScheduleSourceId;
  // As credited on screen.
  name: string;
  url: string;
  // When Electa last compared its copy with the source (YYYY-MM-DD).
  checked: string;
  // Official sources set the dates; news reports describe dates an official body hasn't
  // published yet, and contests resting on one are labelled "expected".
  kind: "official" | "dataset" | "news";
};

export const SCHEDULE_SOURCES: Readonly<Record<ScheduleSourceId, ScheduleSource>> = {
  "us-code-election-day": {
    id: "us-code-election-day",
    name: "U.S. Code, 2 U.S.C. § 7 and 3 U.S.C. § 1 (Election Day: the Tuesday after the first Monday in November of even years)",
    url: "https://www.law.cornell.edu/uscode/text/2/7",
    checked: "2026-12-17",
    kind: "official",
  },
  "senate-class-3": {
    id: "senate-class-3",
    name: "U.S. Senate, Class III senators (terms end January 2029)",
    url: "https://www.senate.gov/senators/Class_III.htm",
    checked: "2026-12-17",
    kind: "official",
  },
  "cks-governor-2024": {
    id: "cks-governor-2024",
    name: "Governors elected in 2024 (Cha, Kuriwaki and Snyder, CC0); New Hampshire and Vermont elect every two years",
    url: "https://doi.org/10.7910/DVN/DGDRDT",
    checked: "2026-12-17",
    kind: "dataset",
  },
  "census-apportionment-2020": {
    id: "census-apportionment-2020",
    name: "U.S. Census Bureau, 2020 Census apportionment results",
    url: "https://www.census.gov/data/tables/2020/dec/2020-apportionment-data.html",
    checked: "2026-12-17",
    kind: "official",
  },
  "archives-electoral-allocation": {
    id: "archives-electoral-allocation",
    name: "National Archives, Distribution of Electoral Votes (2024 and 2028 elections)",
    url: "https://www.archives.gov/electoral-college/allocation",
    checked: "2026-12-18",
    kind: "official",
  },
  "ky-board-of-elections-2027": {
    id: "ky-board-of-elections-2027",
    name: "Kentucky State Board of Elections, 2027 Election Calendar",
    url: "https://elect.ky.gov/Resources/Documents/2027%20Election%20Calendar.pdf",
    checked: "2026-12-17",
    kind: "official",
  },
  "la-ethics-2027": {
    id: "la-ethics-2027",
    name: "Louisiana Board of Ethics, reporting schedule for the October 9 and November 20, 2027 elections",
    url: "https://ethics.la.gov/Pub/CampFinan/Sched/20271009.pdf",
    checked: "2026-12-17",
    kind: "official",
  },
  "ms-sos-2026-2027": {
    id: "ms-sos-2026-2027",
    name: "Mississippi Secretary of State, Election Calendar 2026–2027",
    url: "https://www.sos.ms.gov/sites/default/files/publications/Election%20Calendar_2026.pdf",
    checked: "2026-12-17",
    kind: "official",
  },
  "mpr-mn-senate-2027": {
    id: "mpr-mn-senate-2027",
    name: "MPR News, “Minnesota will have a 2027 U.S. Senate election” (November 23, 2026)",
    url: "https://www.mprnews.org/story/2026/11/23/minnesota-will-have-a-2027-us-senate-election-to-fill-amy-klobuchar-seat",
    checked: "2026-12-17",
    kind: "news",
  },
  "rollcall-tn-senate-2028": {
    id: "rollcall-tn-senate-2028",
    name: "Roll Call, “3 senators are headed to governor’s mansions” (December 11, 2026)",
    url: "https://www.rollcall.com/2026/12/11/senators-governor-appointments-klobuchar-blackburn-tuberville",
    checked: "2026-12-17",
    kind: "news",
  },
};
