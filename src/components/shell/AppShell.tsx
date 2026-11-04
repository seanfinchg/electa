"use client";

import AppBar from "@mui/material/AppBar";
import BottomNavigation from "@mui/material/BottomNavigation";
import BottomNavigationAction from "@mui/material/BottomNavigationAction";
import Button from "@mui/material/Button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { NavIcon } from "@/components/shell/NavIcon.tsx";
import { isActive, NAV_ITEMS } from "@/components/shell/nav.ts";
import { ThemeToggle } from "@/components/shell/ThemeToggle.tsx";

// Top bar with the wordmark and primary nav on wide screens; a bottom bar on phones.
export const AppShell = ({ children }: { children: ReactNode }) => {
  const pathname = usePathname();
  const current = NAV_ITEMS.find((item) => isActive(pathname, item.href))?.href ?? false;

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-card bg-surface px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <AppBar position="sticky" className="border-b border-line bg-surface/90 backdrop-blur">
        <nav
          aria-label="Primary"
          className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4"
        >
          <Link href="/" className="me-4 text-lg font-bold tracking-tight text-ink">
            Electa
          </Link>
          <div className="hidden flex-1 items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => (
              <Button
                key={item.href}
                component={Link}
                href={item.href}
                aria-current={current === item.href ? "page" : undefined}
                className={
                  current === item.href ? "bg-surface-2 text-ink" : "text-muted hover:text-ink"
                }
              >
                {item.label}
              </Button>
            ))}
          </div>
          <div className="ms-auto">
            <ThemeToggle />
          </div>
        </nav>
      </AppBar>

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 md:pb-10">
        {children}
      </main>

      <footer className="hidden border-t border-line py-6 text-sm text-muted md:block">
        <div className="mx-auto max-w-6xl px-4">
          Electa shows data from public sources and credits each one.{" "}
          <Link href="/sources" className="text-accent underline underline-offset-2">
            See all sources
          </Link>
          .
        </div>
      </footer>

      <BottomNavigation
        component="nav"
        aria-label="Primary"
        showLabels
        value={current}
        className="fixed inset-x-0 bottom-0 border-t border-line bg-surface md:hidden"
      >
        {NAV_ITEMS.map((item) => (
          <BottomNavigationAction
            key={item.href}
            component={Link}
            href={item.href}
            value={item.href}
            label={item.label}
            icon={<NavIcon name={item.icon} />}
          />
        ))}
      </BottomNavigation>
    </div>
  );
};
