// Every external source Electa reads, as shown on /sources. Keep in step with
// docs/DATA-SOURCES.md: a source is added here when its adapter ships.
export type SourceInfo = {
  id: string;
  name: string;
  url: string;
  provides: string;
  attribution: string;
};

export const SOURCES: readonly SourceInfo[] = [];
