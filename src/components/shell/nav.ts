// Primary navigation. An entry is added when its page ships, never before.
export type NavItem = {
  href: string;
  label: string;
  icon: "home" | "live" | "map" | "vote" | "poll" | "info";
};

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/live", label: "Live", icon: "live" },
  { href: "/map", label: "Live map", icon: "map" },
  { href: "/vote", label: "How to vote", icon: "vote" },
  { href: "/polls", label: "Polls", icon: "poll" },
  { href: "/sources", label: "Sources", icon: "info" },
];

// "/" is active only on the home page; other entries also cover their sub-pages.
export const isActive = (pathname: string, href: string): boolean =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
