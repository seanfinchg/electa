"use client";

import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import { useColorScheme } from "@mui/material/styles";

import { nextMode, type Mode } from "@/components/shell/theme-mode.ts";

const LABEL: Record<Mode, string> = {
  system: "Theme: follows your device",
  light: "Theme: light",
  dark: "Theme: dark",
};

// Cycles system → light → dark. MUI stores the choice and sets the class on <html>.
export const ThemeToggle = () => {
  const { mode, setMode } = useColorScheme();
  // `mode` is undefined until hydration; render a stable placeholder meanwhile.
  const current: Mode = mode ?? "system";
  const label = LABEL[current];

  return (
    <Tooltip title={label}>
      <IconButton aria-label={`${label}. Change theme`} onClick={() => setMode(nextMode(current))}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M12 3.5a8.5 8.5 0 0 0 0 17z" fill="currentColor" />
        </svg>
      </IconButton>
    </Tooltip>
  );
};
