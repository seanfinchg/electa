// Historical datasets print names in capitals ("DAVID H. (DAVE) MCCORMICK"). Electa shows them
// in title case, spelled exactly as the source spells them. Mixed-case surnames the capitals hide
// (DeConcini) can't be recovered, so they show as "Deconcini".

const ROMAN = /^(?:ii|iii|iv)[.,]?$/;

// A name a source already prints in mixed case ("Pierre S. du Pont IV") is kept as spelled; only
// all-capital names are title-cased.
export const displayName = (name: string): string =>
  /[a-z]/.test(name) ? name.trim().replaceAll(/\s+/g, " ") : titleCase(name);

export const titleCase = (name: string): string =>
  name
    .trim()
    .replaceAll(/\s+/g, " ")
    .toLowerCase()
    // First letter of each word, and after a hyphen, apostrophe, quote, bracket or initial.
    .replaceAll(
      /(^|[\s\-'"(.])([a-z])/g,
      (_match, before: string, letter: string) => `${before}${letter.toUpperCase()}`,
    )
    .replaceAll(/\bMc([a-z])/g, (_match, letter: string) => `Mc${letter.toUpperCase()}`)
    .split(" ")
    .map((word) => (ROMAN.test(word.toLowerCase()) ? word.toUpperCase() : word))
    .join(" ");
