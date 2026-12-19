import type { DatasetSource } from "@/lib/history/schema.ts";

// MIT Election Data and Science Lab, on Harvard Dataverse (CC0).
export const MEDSL_SENATE: DatasetSource = {
  id: "medsl-senate",
  publisher: "MIT Election Data and Science Lab",
  title: "U.S. Senate statewide 1976–2024",
  version: "8.0",
  released: "2026-05-11",
  licence: "CC0 1.0",
  url: "https://doi.org/10.7910/DVN/PEJ5QU",
  fileId: 13887039,
  format: "csv",
};

// Statewide presidential returns, one row per candidate per party line. No guestbook. MEDSL's
// county file (2000–2024) needs a guestbook form, so county results aren't built (DECISIONS).
export const MEDSL_PRESIDENT: DatasetSource = {
  id: "medsl-president",
  publisher: "MIT Election Data and Science Lab",
  title: "U.S. President 1976–2024",
  version: "10.1",
  released: "2026-09-04",
  licence: "CC0 1.0",
  url: "https://doi.org/10.7910/DVN/42MVDX",
  fileId: 13887042,
  format: "csv",
};

// District returns 1976–2022, one row per candidate per party line. Dataverse asks for a guestbook
// form (name, email, institution) before download, so the build reads TidyTuesday's copy of the
// same version 12 file (CC0), pinned to its commit. Used for 1976–2004; from 2006 the House comes
// from the Cha, Kuriwaki and Snyder file (DECISIONS D-44).
export const MEDSL_HOUSE: DatasetSource = {
  id: "medsl-house",
  publisher: "MIT Election Data and Science Lab",
  title: "U.S. House 1976–2022",
  version: "12.0",
  released: "2023-07-07",
  licence: "CC0 1.0",
  url: "https://doi.org/10.7910/DVN/IG0UN2",
  fileId: 7236183,
  format: "csv",
  mirror: {
    url: "https://raw.githubusercontent.com/rfordatascience/tidytuesday/5fd005949175ace3551f3f7488c4685d6e48a2ee/data/2023/2023-11-07/house.csv",
    sha256: "5caf4450f5edc0ae17ef566dcb2785cfde3b097df31e6d0b9c51dac3e817f1ba",
    note: "TidyTuesday (R for Data Science community), CC0 1.0",
  },
};
