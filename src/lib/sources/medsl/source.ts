import type { DatasetSource } from "@/lib/history/schema.ts";

// MIT Election Data and Science Lab, on Harvard Dataverse (CC0). Its House file needs a
// guestbook form (name, email, institution) before download, so House history comes from the
// Cha, Kuriwaki and Snyder dataset instead (DECISIONS D-26).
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
