import Link from "next/link";

const NotFound = () => (
  <div className="flex flex-col items-start gap-3 py-10">
    <h1 className="text-2xl font-bold text-ink">Page not found</h1>
    <p className="text-muted">That page doesn&apos;t exist, or it moved.</p>
    <Link href="/" className="text-accent underline underline-offset-2">
      Back to the home page
    </Link>
  </div>
);

export default NotFound;
