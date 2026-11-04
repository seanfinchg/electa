import type { ElectionId } from "@/lib/elections.ts";

// Senate seats filled by special election, by state. Sources key specials by state like regular
// seats. 2026 specials: Florida and Ohio (source: Wikipedia, "2026 United States Senate
// elections").
export const SENATE_SPECIALS: Readonly<Partial<Record<ElectionId, readonly string[]>>> = {
  "2026-general": ["FL", "OH"],
};
