import Chip from "@mui/material/Chip";

import type { RaceDetail } from "@/lib/races/race-detail.ts";

const STATUS_CLASS: Readonly<Record<RaceDetail["statusKind"], string>> = {
  called: "border-ok text-ok",
  runoff: "border-warn text-warn",
  "not-called": "border-line text-muted",
};

// A race's call status in words, with its caller ("Called by civicAPI decision desk").
export const RaceStatusChip = ({
  kind,
  label,
}: {
  kind: RaceDetail["statusKind"];
  label: string;
}) => (
  <Chip
    size="small"
    variant="outlined"
    label={label}
    className={`w-fit font-medium ${STATUS_CLASS[kind]}`}
  />
);
