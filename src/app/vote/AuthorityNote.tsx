// Shown on every vote page: Electa gathers official links but never decides how to vote.
export const AuthorityNote = () => (
  <aside
    aria-label="Official sources are the final authority"
    className="rounded-card border border-accent bg-surface p-4"
  >
    <p className="font-semibold text-ink">
      Your state and county election office has the final say.
    </p>
    <p className="mt-1 text-muted">
      Electa links to official sources and isn&apos;t one. Rules and deadlines can change and can
      differ by county, so confirm with your state or county election office before you act.
    </p>
  </aside>
);
