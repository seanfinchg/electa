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
