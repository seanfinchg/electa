// Structured server logs: one JSON line per event on stdout/stderr, which Coolify collects.
// Use this instead of console (lint forbids console).
type Level = "debug" | "info" | "warn" | "error";
type Fields = Readonly<Record<string, unknown>>;

export const formatLine = (level: Level, message: string, fields: Fields, now: Date): string =>
  `${JSON.stringify({ at: now.toISOString(), level, message, ...fields })}\n`;

const write =
  (level: Level) =>
  (message: string, fields: Fields = {}) => {
    const line = formatLine(level, message, fields, new Date());
    if (level === "error" || level === "warn") process.stderr.write(line);
    else process.stdout.write(line);
  };

export const logger = {
  debug: write("debug"),
  info: write("info"),
  warn: write("warn"),
  error: write("error"),
};
