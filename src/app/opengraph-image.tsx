import { ImageResponse } from "next/og";

import { OG_SIZE, OgCard } from "@/components/shell/OgCard.tsx";

export const alt = "Electa: US elections in one place";
export const size = OG_SIZE;
export const contentType = "image/png";

const Image = () =>
  new ImageResponse(
    <OgCard kicker="US elections in one place" heading="Results, maps, polls and how to vote" />,
    OG_SIZE,
  );

export default Image;
