import Link from "next/link";

export type TabLink = { href: string; label: string };

// A segmented switch between sibling pages (Senate / Governor). Each option is a plain link, so it
// works without JavaScript, each view has its own URL, and every option is its own Tab stop; the
// current page is marked with `aria-current`, not a pressed-button state.
export const TabLinks = ({
  label,
  links,
  current,
}: {
  label: string;
  links: readonly TabLink[];
  current: string;
}) => (
  <nav aria-label={label} className="w-fit">
    <ul className="flex flex-wrap overflow-hidden rounded-control border border-line bg-surface">
      {links.map((link) => {
        const isCurrent = link.href === current;
        return (
          <li key={link.href} className="border-line not-first:border-s">
            <Link
              href={link.href}
              aria-current={isCurrent ? "page" : undefined}
              className={`flex min-h-11 items-center px-4 text-sm font-semibold -outline-offset-3 ${
                isCurrent
                  ? "bg-accent-soft text-ink"
                  : "text-muted hover:bg-surface-2 hover:text-ink"
              }`}
            >
              {link.label}
            </Link>
          </li>
        );
      })}
    </ul>
  </nav>
);
