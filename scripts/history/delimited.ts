// Parses the delimited text files the history datasets ship as: MEDSL's CSV (RFC 4180 quoting,
// with doubled quotes inside quoted fields) and Dataverse's tab-separated exports (quoted
// strings, no embedded tabs). Returns one record per row, keyed by the header line.

export type Row = Readonly<Record<string, string>>;

const splitLine = (line: string, delimiter: string): string[] => {
  const fields: string[] = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (quoted && char === '"' && line[index + 1] === '"') {
      field += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      fields.push(field);
      field = "";
    } else {
      field += char;
    }
  }
  fields.push(field);
  return fields;
};

// Rows whose quotes don't close continue on the next physical line.
const logicalLines = (text: string): string[] => {
  const lines: string[] = [];
  let pending = "";
  for (const physical of text.replaceAll("\r\n", "\n").split("\n")) {
    pending = pending === "" ? physical : `${pending}\n${physical}`;
    const quotes = pending.split('"').length - 1;
    if (quotes % 2 === 0) {
      if (pending.trim() !== "") lines.push(pending);
      pending = "";
    }
  }
  if (pending.trim() !== "") lines.push(pending);
  return lines;
};

export const parseDelimited = (text: string, delimiter: "," | "\t"): Row[] => {
  const [header, ...lines] = logicalLines(text.replace(/^﻿/, ""));
  if (header === undefined) return [];
  const names = splitLine(header, delimiter).map((name) => name.trim());
  return lines.map((line) => {
    const fields = splitLine(line, delimiter);
    return Object.fromEntries(names.map((name, index) => [name, fields[index] ?? ""]));
  });
};
