// House seats per state from the 2020 Census apportionment (U.S. Census Bureau, public domain),
// in effect for the 2022 to 2030 elections. A state's electoral votes are its House seats plus
// its two senators; the District of Columbia has three (23rd Amendment). The same figures are
// published by the National Archives for the 2024 and 2028 elections.
export const HOUSE_SEATS_2020: Readonly<Record<string, number>> = {
  AL: 7,
  AK: 1,
  AZ: 9,
  AR: 4,
  CA: 52,
  CO: 8,
  CT: 5,
  DE: 1,
  FL: 28,
  GA: 14,
  HI: 2,
  ID: 2,
  IL: 17,
  IN: 9,
  IA: 4,
  KS: 4,
  KY: 6,
  LA: 6,
  ME: 2,
  MD: 8,
  MA: 9,
  MI: 13,
  MN: 8,
  MS: 4,
  MO: 8,
  MT: 2,
  NE: 3,
  NV: 4,
  NH: 2,
  NJ: 12,
  NM: 3,
  NY: 26,
  NC: 14,
  ND: 1,
  OH: 15,
  OK: 5,
  OR: 6,
  PA: 17,
  RI: 2,
  SC: 7,
  SD: 1,
  TN: 9,
  TX: 38,
  UT: 4,
  VT: 1,
  VA: 11,
  WA: 10,
  WV: 2,
  WI: 8,
  WY: 1,
};

const DC_ELECTORS = 3;

// Undefined for anything that isn't a state or DC, so a typo can't quietly count as zero.
export const electoralVotes2020 = (postal: string): number | undefined => {
  if (postal === "DC") return DC_ELECTORS;
  const seats = HOUSE_SEATS_2020[postal];
  return seats === undefined ? undefined : seats + 2;
};
