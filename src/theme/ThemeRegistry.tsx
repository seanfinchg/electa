"use client";

import { ThemeProvider } from "@mui/material/styles";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import type { ReactNode } from "react";

import { theme } from "@/theme/theme.ts";

// Emotion styles go in `@layer mui` (below Tailwind utilities, see globals.css). No CssBaseline:
// Tailwind's preflight is the reset.
export const ThemeRegistry = ({ children }: { children: ReactNode }) => (
  <AppRouterCacheProvider options={{ enableCssLayer: true }}>
    <ThemeProvider theme={theme} defaultMode="system">
      {children}
    </ThemeProvider>
  </AppRouterCacheProvider>
);
