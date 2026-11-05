# Electa brand

The identity in one line: **newsprint and ink, one teal accent, a serif that reports and a sans
that counts.** Authoritative like a paper of record, clear like a reference map, with a little
personality in the details. It must never read as partisan.

The values live in code: `src/theme/tokens.css` (every colour, font, radius and shadow, light and
dark), mapped to Tailwind names in `src/app/globals.css` and to MUI in `src/theme/theme.ts`. This
page explains them; the code is the source of truth.

## Wordmark and icon

- **Mark:** a capital E drawn as a horizontal bar chart on its axis: a thin stem, three bars of
  different lengths. The letter and the data are the same shape. The middle bar carries the
  teal accent; the rest is ink.
- **Wordmark:** the mark plus "Electa" in Newsreader semibold, tight tracking
  (`src/components/ui/Wordmark.tsx`, sizes `md` for the masthead and `sm` for the footer). The
  name is live text, not outlines, so it is read once by screen readers.
- **App icon:** the same mark in paper and teal on an ink tile (`src/app/icon.svg`), so it reads
  on light and dark browser chrome. PNGs (`src/app/apple-icon.png`, `public/icon-*.png`, one
  maskable) are rendered from the SVG; re-render them if the SVG changes.
- Don't recolour the mark with party colours, stretch it, or put it on a busy background.

## Type

| Role                                  | Face        | Notes                                                                         |
| ------------------------------------- | ----------- | ----------------------------------------------------------------------------- |
| Headlines (`h1`, `h2`, the wordmark)  | Newsreader  | Variable, with optical sizes; set automatically on `h1`/`h2` in `globals.css` |
| Everything else: text, UI and numbers | Public Sans | Variable; numbers use `tabular-nums` in tables, tallies and times             |

- Both are loaded with `next/font/google` (`src/theme/fonts.ts`) and self-hosted at build time,
  so visitors never contact Google. Licence: SIL Open Font License 1.1 for both.
- Card-level headings (`h3` and below) stay in the sans so data blocks read as one voice.
  `font-serif` is available when a card title should carry the headline voice.
- **Kicker:** the `kicker` utility (small, bold, uppercase, tracked) labels a section or a data
  block above its headline ("EXPLORE", "01").

## Colour

| Group   | Tokens                                                             | Use                                                                     |
| ------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| Paper   | `bg`, `surface`, `surface-2`, `line`, `line-strong`                | Warm newsprint page, white cards, darker paper for wells and bar tracks |
| Ink     | `ink`, `muted`                                                     | Text. Muted still meets 4.5:1 on every surface                          |
| Brand   | `accent`, `accent-ink`, `accent-soft`, `focus`                     | "Ballot teal": links, primary actions, focus rings, the masthead rule   |
| Status  | `ok`, `warn`, `bad`                                                | The live light and error states, always with words                      |
| Parties | `dem`, `rep`, `ind` and their `-soft` forms, `uncalled`, `no-race` | Data only. US convention: Democratic blue, Republican red, others ochre |

- The accent is teal because it belongs to no party, isn't a blend of red and blue, and holds
  contrast in both schemes. Party colours appear only in data, never in chrome or branding.
- Colour is never the only signal: uncalled races are hatched, winners have a check mark, the
  live light has words, every bar has a label.
- Dark mode is first-class, not inverted: a near-black page, slightly lifted cards, warm
  off-white ink, a lighter teal and lighter party colours tuned for the dark ground.
- `tokens.test.ts` checks every text pair for 4.5:1 and every data mark for 3:1 in both schemes,
  and that light and dark define the same tokens.

## Shape, space and elevation

- **Radius:** `rounded-control` 4px (buttons, inputs), `rounded-card` 8px (cards, panels, MUI's
  base), `rounded-panel` 14px (large surfaces). Small radii read as print, not as an app.
- **Space:** Tailwind's 4px scale. Page gutter 16px on phones, 24px from `md`; 24–40px between
  sections; 16–24px inside cards.
- **Elevation:** mostly flat with hairline borders. `shadow-card` is a hairline lift for cards;
  `shadow-raised` is for things that float (tooltips, popovers).

## Data viz

- **Maps:** shapes are parted by a `map-edge` hairline (white on paper, near-black in dark);
  the selected shape gets an ink outline; uncalled shapes are hatched grey.
- **Bars:** seat bars fill the card width with segments parted by the same hairline and the
  majority line drawn in ink across the bar. Candidate bars sit on a `surface-2` track.
- **Charts:** axes use `axis` (line-strong, 3:1 against the page), gridlines use `grid` (line).
  Labels in the sans, numbers tabular, units and the source stated beside the chart.

## Motion and focus

- Motion is small and functional: the live light pulses while a refresh is in flight, map zooms
  ease over 450ms, cards change border colour on hover. All of it stops under
  `prefers-reduced-motion` (`motion-reduce:`).
- Every interactive element shows a 3px `focus` ring with a 2px offset; tap targets are at least
  44px.

## Voice

Plain, neutral and specific (`.claude/rules/neutrality.md`). Headlines say what the page shows
("2026 Senate results"), not how to feel about it.
