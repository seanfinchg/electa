import type { NavItem } from "@/components/shell/nav.ts";

// Inline icons (Material Symbols outlines), so the shell needs no icon package.
const PATHS: Record<NavItem["icon"], string> = {
  home: "M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z",
  // A dot inside a ring (drawn even-odd, so the ring is hollow).
  live: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16",
  map: "m9 4-6 2v14l6-2 6 2 6-2V4l-6 2zm0 2.2 6 2v11.6l-6-2z",
  vote: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2m0 2v14h14V5zm4.5 11.5L6 13l1.4-1.4 2.1 2.1 6.1-6.1L17 9z",
  // Three bars of different heights.
  poll: "M4 20h16v-2H4zM5 16h3V9H5zm5.5 0h3V4h-3zm5.5 0h3v-5h-3z",
  info: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m1 15h-2v-6h2zm0-8h-2V7h2z",
};

export const NavIcon = ({ name }: { name: NavItem["icon"] }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" className="fill-current">
    <path d={PATHS[name]} fillRule="evenodd" />
  </svg>
);
