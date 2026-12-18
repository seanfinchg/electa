import type { OfficialLink } from "@/lib/vote/vote-info.ts";

// E-30 hook: the vote section shows a CivicDuty link once Sean supplies its address (ATTENTION
// A-6). Until then this returns nothing and no link is shown; the address is never guessed.
export const civicDutyLink = (): OfficialLink | undefined => undefined;
