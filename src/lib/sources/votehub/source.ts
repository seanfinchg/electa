import type { SourceMeta } from "@/lib/sources/fetch-source.ts";

export const VOTEHUB: SourceMeta = {
  id: "votehub",
  name: "VoteHub",
  url: "https://votehub.com/polls/",
};

// The licence VoteHub publishes its poll API under (votehub.com/polls/api): CC BY 4.0, which
// asks for credit, a link to the licence and a note of changes.
export const VOTEHUB_LICENCE = {
  name: "CC BY 4.0",
  url: "https://creativecommons.org/licenses/by/4.0/",
} as const;
