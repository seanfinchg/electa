import type { DatasetSource } from "@/lib/history/schema.ts";

// Jeremiah Cha, Shiro Kuriwaki and James M. Snyder, Jr., on Harvard Dataverse (CC0): House,
// Senate and governor general elections from 2006, with each race's recorded winner and runoffs.
export const CKS_CANDIDATES: DatasetSource = {
  id: "cks-candidates",
  publisher: "Cha, Kuriwaki and Snyder",
  title: "Candidates in American General Elections",
  version: "4.1",
  released: "2026-02-15",
  licence: "CC0 1.0",
  url: "https://doi.org/10.7910/DVN/DGDRDT",
  fileId: 13461690,
  format: "tab",
};
