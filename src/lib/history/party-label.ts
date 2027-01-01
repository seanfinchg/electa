// How a past result's party reads on screen. MEDSL's files print "Democrat" in some years and
// "Democratic" in others; Electa says "Democratic", as its race pages do. Every other label keeps
// the source's wording, since it can add meaning ("Democratic-Farmer-Labor", "Conservative").
export const displayPartyLabel = (label: string): string =>
  label === "Democrat" ? "Democratic" : label;
