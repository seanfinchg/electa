import InitColorSchemeScript from "@mui/material/InitColorSchemeScript";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "@/app/globals.css";
import { AppShell } from "@/components/shell/AppShell.tsx";
import { ThemeRegistry } from "@/theme/ThemeRegistry.tsx";

export const metadata: Metadata = {
  title: { default: "Electa", template: "%s · Electa" },
  description:
    "US elections in one place: results, called races, maps, polls and how to vote, from public sources.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7f9" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1216" },
  ],
};

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="en" suppressHydrationWarning>
    <body>
      {/* Sets the light/dark class before paint, so there is no flash of the wrong theme. */}
      <InitColorSchemeScript attribute="class" defaultMode="system" />
      <ThemeRegistry>
        <AppShell>{children}</AppShell>
      </ThemeRegistry>
    </body>
  </html>
);

export default RootLayout;
