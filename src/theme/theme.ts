import { createTheme } from "@mui/material/styles";

// MUI reads the same CSS variables as Tailwind (src/theme/tokens.css), so a token change moves
// both. `nativeColor` lets MUI derive hover and alpha shades with CSS relative colours instead of
// needing literal hex values. The `.dark`/`.light` class on <html> picks the scheme.
const token = (name: string) => `var(--electa-${name})`;

const palette = {
  primary: { main: token("accent"), contrastText: token("accent-ink") },
  error: { main: token("bad") },
  warning: { main: token("warn") },
  success: { main: token("ok") },
  background: { default: token("bg"), paper: token("surface") },
  text: { primary: token("ink"), secondary: token("muted") },
  divider: token("line"),
};

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: "class", nativeColor: true },
  colorSchemes: { light: { palette }, dark: { palette } },
  // Matches --electa-radius (8px); MUI needs a number here to scale its own radii.
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: token("font-sans"),
    h1: { fontFamily: token("font-serif") },
    h2: { fontFamily: token("font-serif") },
    button: { textTransform: "none", fontWeight: 600 },
  },
  components: {
    // MUI resets `outline` on its buttons, which hides the focus ring every plain link gets from
    // globals.css. Keyboard focus (`.Mui-focusVisible`) gets the same token outline back.
    MuiButtonBase: {
      defaultProps: { disableRipple: false },
      styleOverrides: {
        root: {
          "&.Mui-focusVisible": { outline: `3px solid ${token("focus")}`, outlineOffset: "2px" },
        },
      },
    },
    // Toggle groups in both themes: unselected options in the muted text colour, the selected one
    // in ink on the soft accent, so the choice never rests on MUI's default greys.
    MuiToggleButton: {
      styleOverrides: {
        root: {
          color: token("muted"),
          borderColor: token("line"),
          "&.Mui-selected, &.Mui-selected:hover": {
            color: token("ink"),
            backgroundColor: token("accent-soft"),
          },
        },
      },
    },
    MuiPaper: { defaultProps: { elevation: 0 } },
    MuiAppBar: { defaultProps: { elevation: 0, color: "inherit" } },
  },
});
