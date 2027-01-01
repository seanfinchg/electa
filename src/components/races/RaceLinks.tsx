import Link from "next/link";

import type { RelatedLink } from "@/lib/races/related-links.ts";

// Links from a seat's page to its other views (past results, polls, the live race), in one place
// so the race and past-results pages cross-link the same way. Each link is a full tap target.
export const RaceLinks = ({ label, links }: { label: string; links: readonly RelatedLink[] }) => (
  <ul aria-label={label} className="flex flex-col sm:flex-row sm:flex-wrap sm:gap-x-6">
    {links.map((link) => (
      <li key={link.href}>
        <Link
          href={link.href}
          className="flex min-h-11 w-fit items-center text-sm text-accent underline underline-offset-2"
        >
          {link.label}
        </Link>
      </li>
    ))}
  </ul>
);
