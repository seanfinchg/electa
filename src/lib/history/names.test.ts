import { describe, expect, it } from "vitest";

import { displayName, titleCase } from "@/lib/history/names.ts";

describe("titleCase", () => {
  it("title-cases a name the source prints in capitals", () => {
    expect(titleCase("DAVID H. (DAVE) MCCORMICK")).toBe("David H. (Dave) McCormick");
    expect(titleCase("ALFONSE M. D'AMATO")).toBe("Alfonse M. D'Amato");
    expect(titleCase("ELIZABETH COLBERT-BUSCH")).toBe("Elizabeth Colbert-Busch");
  });

  it("keeps suffixes readable", () => {
    expect(titleCase("ROBERT P. (BOB) CASEY, JR.")).toBe("Robert P. (Bob) Casey, Jr.");
    expect(titleCase("JOHN SMITH III")).toBe("John Smith III");
  });
});

describe("displayName", () => {
  it("keeps a name the source prints in mixed case and title-cases capitals", () => {
    expect(displayName("Candidate DeVries  du Pont")).toBe("Candidate DeVries du Pont");
    expect(displayName("CANDIDATE MCNAME")).toBe("Candidate McName");
  });
});
