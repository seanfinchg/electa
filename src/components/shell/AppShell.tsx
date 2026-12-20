"use client";

import AppBar from "@mui/material/AppBar";
import BottomNavigation from "@mui/material/BottomNavigation";
import BottomNavigationAction from "@mui/material/BottomNavigationAction";
import Button from "@mui/material/Button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import type { BuildLabel } from "@/components/shell/build-label.ts";
import { SOURCE_URL } from "@/components/shell/build-label.ts";
import { NavIcon } from "@/components/shell/NavIcon.tsx";
import { CIVIC_DUTY } from "@/lib/vote/civicduty.ts";
import { currentNavHref, FOOTER_LINKS, NAV_ITEMS } from "@/components/shell/nav.ts";
import { ThemeToggle } from "@/components/shell/ThemeToggle.tsx";
import { Wordmark } from "@/components/ui/Wordmark.tsx";

// The masthead: a teal rule, the wordmark and primary nav on wide screens (the current page is
// underlined), a bottom bar on phones, and a footer that says how Electa works and which build
// is running. On phones the masthead nav and the bottom bar both show, so each has its own name.
export const AppShell = ({ children, build }: { children: ReactNode; build: BuildLabel }) => {
  const pathname = usePathname();
  const current = currentNavHref(pathname) ?? false;

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-card bg-surface px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <AppBar position="sticky" className="border-b border-line bg-surface/95 backdrop-blur">
        <div aria-hidden="true" className="h-1 bg-accent" />
        <nav
          aria-label="Primary"
          className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4 md:h-16 md:px-6"
        >
          <Link href="/" className="me-6 flex min-h-11 items-center rounded-control">
            <Wordmark />
          </Link>
          <div className="hidden h-full flex-1 items-stretch gap-1 md:flex">
            {NAV_ITEMS.map((item) => (
              <Button
                key={item.href}
                component={Link}
                href={item.href}
                aria-current={current === item.href ? "page" : undefined}
                className={`rounded-none border-0 border-y-2 border-solid border-t-transparent px-3 font-semibold hover:bg-transparent ${
                  current === item.href
                    ? "border-b-accent text-ink"
                    : "border-b-transparent text-muted hover:border-b-line-strong hover:text-ink"
                }`}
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

      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-12 md:px-6 md:pt-10">
        {children}
      </main>

      <footer className="border-t border-line bg-surface pb-20 md:pb-0">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 md:flex-row md:justify-between md:px-6">
          <div className="flex max-w-md flex-col gap-3">
            <Wordmark size="sm" />
            <p className="text-sm text-muted">
              A nonpartisan guide to US elections. Electa owns no data: every number comes from a
              public source, credited where it appears. Race calls are made by the sources named,
              not by Electa.
            </p>
          </div>
          <nav aria-label="Footer">
            <ul className="flex flex-col gap-1 text-sm">
              {[...NAV_ITEMS.filter((item) => item.href !== "/"), ...FOOTER_LINKS].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex min-h-11 items-center text-ink underline-offset-4 hover:text-accent hover:underline md:min-h-8"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 border-t border-line px-4 py-2 text-xs text-muted md:px-6">
          <p className="flex min-h-11 items-center gap-1 md:min-h-8">
            <span>{build.version}</span>
            {build.commit === undefined ? null : (
              <>
                <span aria-hidden="true">·</span>
                <a
                  href={build.commit.href}
                  aria-label={`Commit ${build.commit.short} on GitHub`}
                  className="text-muted underline-offset-4 hover:text-accent hover:underline"
                >
                  {build.commit.short}
                </a>
              </>
            )}
            {build.context === undefined ? null : (
              <>
                <span aria-hidden="true">·</span>
                <span>{build.context}</span>
              </>
            )}
          </p>
          <p className="py-3 md:py-2">
            Related:{" "}
            <a
              href={CIVIC_DUTY.url}
              rel="noopener noreferrer"
              className="text-muted underline underline-offset-4 hover:text-accent"
            >
              {CIVIC_DUTY.name}
            </a>{" "}
            (Georgia legislation and officials, independent site)
          </p>
          <a
            href={SOURCE_URL}
            className="flex min-h-11 items-center text-muted underline-offset-4 hover:text-accent hover:underline md:min-h-8"
          >
            Source on GitHub
          </a>
        </div>
      </footer>

      <BottomNavigation
        component="nav"
        aria-label="Sections"
        showLabels
        value={current}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface md:hidden"
      >
        {NAV_ITEMS.map((item) => (
          <BottomNavigationAction
            key={item.href}
            component={Link}
            href={item.href}
            value={item.href}
            label={item.shortLabel}
            aria-label={item.label === item.shortLabel ? undefined : item.label}
            icon={<NavIcon name={item.icon} />}
            className="min-w-0 flex-1 px-1"
          />
        ))}
      </BottomNavigation>
    </div>
  );
};
