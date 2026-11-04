export type Mode = "system" | "light" | "dark";

const ORDER: readonly Mode[] = ["system", "light", "dark"];

export const nextMode = (mode: Mode): Mode =>
  ORDER[(ORDER.indexOf(mode) + 1) % ORDER.length] ?? "system";
