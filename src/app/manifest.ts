import type { MetadataRoute } from "next";

import { THEME_COLOR } from "@/theme/theme-color.ts";

// The web app manifest: name, colours and the app icons (rendered from src/app/icon.svg).
const manifest = (): MetadataRoute.Manifest => ({
  name: "Electa",
  short_name: "Electa",
  description:
    "US elections in one place: results, called races, maps, polls and how to vote, from public sources.",
  start_url: "/",
  display: "standalone",
  background_color: THEME_COLOR.light,
  theme_color: THEME_COLOR.light,
  icons: [
    { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
});

export default manifest;
