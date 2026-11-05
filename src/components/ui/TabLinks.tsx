"use client";

import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Link from "next/link";

export type TabLink = { href: string; label: string };

// A segmented switch between sibling pages (Senate / Governor). Each option is a real link, so it
// works without JavaScript and each view has its own URL.
export const TabLinks = ({
  label,
  links,
  current,
}: {
  label: string;
  links: readonly TabLink[];
  current: string;
}) => (
  <ToggleButtonGroup
    exclusive
    value={current}
    aria-label={label}
    size="small"
    className="w-fit bg-surface"
  >
    {links.map((link) => (
      <ToggleButton
        key={link.href}
        value={link.href}
        component={Link}
        href={link.href}
        aria-current={link.href === current ? "page" : undefined}
        className="px-4 normal-case"
      >
        {link.label}
      </ToggleButton>
    ))}
  </ToggleButtonGroup>
);
