import InitColorSchemeScript from "@mui/material/InitColorSchemeScript";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "@/app/globals.css";
import { SITE_URL } from "@/app/sitemap-entries.ts";
import { AppShell } from "@/components/shell/AppShell.tsx";
import { buildLabel } from "@/components/shell/build-label.ts";
import { buildInfo } from "@/env.ts";
import { FONT_VARIABLES } from "@/theme/fonts.ts";
import { ThemeRegistry } from "@/theme/ThemeRegistry.tsx";
import { THEME_COLOR } from "@/theme/theme-color.ts";

export const metadata: Metadata = {
  // Resolves each page's relative canonical and og:image to the production host.
  metadataBase: new URL(SITE_URL),
  title: { default: "Electa", template: "%s · Electa" },
  description:
    "US elections in one place: results, called races, maps, polls and how to vote, from public sources.",
  // A static file, so it adds no route handler; its colours are the light --electa-bg.
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLOR.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLOR.dark },
  ],
};

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="en" className={FONT_VARIABLES} suppressHydrationWarning>
    <body>
      {/* Sets the light/dark class before paint, so there is no flash of the wrong theme. */}
      <InitColorSchemeScript attribute="class" defaultMode="system" />
      <ThemeRegistry>
        <AppShell build={buildLabel(buildInfo)}>{children}</AppShell>
      </ThemeRegistry>
    </body>
  </html>
);

export default RootLayout;
