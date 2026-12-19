import type { DatasetSource } from "@/lib/history/schema.ts";

// Firat Ciftci, Elections Archive, 1787–2026 (electionsarchive.com; Harvard Dataverse
// doi:10.7910/DVN/0LY23Q), data under CC BY 4.0. Governor results 1976–2005, read through the
// archive's API on 2026-12-19, when it served release 2026.12 (data as of 2026-12-12), and
// built into public/history/governor.json. The archive asks to be cited with a link to the page
// used; each contest also names its own source, credited on screen as the archive asks.
export const CIFTCI_GOVERNOR: DatasetSource = {
  id: "ciftci",
  publisher: "Firat Ciftci, Elections Archive",
  title: "Elections Archive, 1787–2026: U.S. governor results 1976–2005 from state records",
  version: "2026.12",
  released: "2026-12-13",
  licence: "CC BY 4.0",
  url: "https://electionsarchive.com",
};

// The same archive's governor totals that it read from English Wikipedia articles, which keep
// Wikipedia's CC BY-SA 4.0 licence. Each result links the article it came from.
export const CIFTCI_WIKIPEDIA: DatasetSource = {
  id: "ciftci-wikipedia",
  publisher: "Wikipedia contributors, via Firat Ciftci's Elections Archive",
  title: "U.S. governor results 1976–2005 from Wikipedia articles",
  version: "2026.12",
  released: "2026-12-13",
  licence: "CC BY-SA 4.0",
  url: "https://electionsarchive.com",
};
