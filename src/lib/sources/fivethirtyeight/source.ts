// FiveThirtyEight's data archive on GitHub (CC BY 4.0, frozen after 538 closed in 2025). Past
// polls come from the pollster-ratings raw polls file, pinned to one commit so a rebuild reads
// exactly the same rows (scripts/build-past-polls.ts).
export const FTE_RAW_POLLS = {
  id: "fivethirtyeight-raw-polls",
  publisher: "FiveThirtyEight",
  title: "Pollster ratings: raw polls",
  commit: "be387bc1649413be1c85f2181b2c32aacee24315",
  committed: "2024-01-25",
  licence: { name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" },
  url: "https://github.com/fivethirtyeight/data/tree/master/pollster-ratings",
  file: "pollster-ratings/raw_polls.csv",
} as const;

export const rawPollsUrl = (): string =>
  `https://raw.githubusercontent.com/fivethirtyeight/data/${FTE_RAW_POLLS.commit}/${FTE_RAW_POLLS.file}`;
