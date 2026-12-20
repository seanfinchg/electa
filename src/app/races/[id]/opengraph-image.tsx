import { ImageResponse } from "next/og";

import { raceCardTitle } from "@/app/races/[id]/race-page.ts";
import { OG_SIZE, OgCard } from "@/components/shell/OgCard.tsx";

export const alt = "Electa race results";
export const size = OG_SIZE;
export const contentType = "image/png";

const Image = async ({ params }: { params: Promise<{ id: string }> }) => {
  const heading = raceCardTitle((await params).id) ?? "Race results";
  return new ImageResponse(<OgCard kicker="2026 results" heading={heading} />, OG_SIZE);
};

export default Image;
