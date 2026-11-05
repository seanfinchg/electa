// The Electa mark: an "E" drawn as a horizontal bar chart on its axis, so the letter and the
// data are the same shape. The middle bar carries the brand accent; nothing in it is a party
// colour. The app icon (src/app/icon.svg) draws the same geometry. See docs/brand.md.
const BrandMark = ({ className }: { className: string }) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
    <rect x="4" y="4" width="3" height="24" rx="1" className="fill-current" />
    <rect x="9" y="4" width="19" height="6" rx="1.5" className="fill-current" />
    <rect x="9" y="13" width="13" height="6" rx="1.5" className="fill-accent" />
    <rect x="9" y="22" width="16" height="6" rx="1.5" className="fill-current" />
  </svg>
);

const SIZE = {
  md: { mark: "size-7", text: "text-2xl" },
  sm: { mark: "size-5", text: "text-lg" },
} as const;

// The mark plus the name, set in the headline serif. The name is real text, so it is read out
// once and needs no label.
export const Wordmark = ({ size = "md" }: { size?: keyof typeof SIZE }) => (
  <span className="inline-flex items-center gap-2 text-ink">
    <BrandMark className={`${SIZE[size].mark} shrink-0`} />
    <span className={`font-serif ${SIZE[size].text} leading-none font-semibold tracking-tight`}>
      Electa
    </span>
  </span>
);
