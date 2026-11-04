// WCAG 2.x contrast maths for the design tokens (tested in tokens.test.ts).
const channel = (value: number) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

export const luminance = (hex: string): number => {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (match === null) throw new Error(`Not a #rrggbb colour: ${hex}`);
  const [r, g, b] = [match[1], match[2], match[3]].map((part) =>
    channel(parseInt(part ?? "0", 16)),
  );
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
};

export const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
};

// Reads `--electa-<name>: #hex;` declarations from one selector block of tokens.css.
export const readTokens = (css: string, selector: ":root" | ".dark"): Record<string, string> => {
  const start = css.indexOf(selector === ":root" ? ":root" : "\n.dark");
  const block = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries(
    [...block.matchAll(/--electa-([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [
      m[1] ?? "",
      m[2] ?? "",
    ]),
  );
};
