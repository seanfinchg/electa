// Primary navigation. An entry is added when its page ships, never before. `shortLabel` is for
// the phone bar, where six labels share 390px; `sections` are the paths the entry stands for.
export type NavItem = {
  href: string;
  label: string;
  shortLabel: string;
  sections: readonly string[];
  icon: "home" | "live" | "map" | "vote" | "poll" | "info";
};

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Home", shortLabel: "Home", sections: ["/"], icon: "home" },
  { href: "/live", label: "Live", shortLabel: "Live", sections: ["/live"], icon: "live" },
  // Race pages are reached from the map, so the map entry covers them.
  {
    href: "/map",
    label: "Live map",
    shortLabel: "Map",
    sections: ["/map", "/races"],
    icon: "map",
  },
  { href: "/vote", label: "How to vote", shortLabel: "Vote", sections: ["/vote"], icon: "vote" },
  { href: "/polls", label: "Polls", shortLabel: "Polls", sections: ["/polls"], icon: "poll" },
  {
    href: "/sources",
    label: "Sources",
    shortLabel: "Sources",
    sections: ["/sources"],
    icon: "info",
  },
];

// Footer-only links: sections reached from the home page that don't fit the phone bar.
export const FOOTER_LINKS: readonly Pick<NavItem, "href" | "label">[] = [
  { href: "/elections", label: "Elections by year" },
];

// "/" is active only on the home page; other sections also cover their sub-pages.
export const isActive = (pathname: string, section: string): boolean =>
  section === "/" ? pathname === "/" : pathname === section || pathname.startsWith(`${section}/`);

// The nav entry for the page being shown, if any.
export const currentNavHref = (pathname: string): string | undefined =>
  NAV_ITEMS.find((item) => item.sections.some((section) => isActive(pathname, section)))?.href;
