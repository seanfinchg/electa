"use client";

import Button from "@mui/material/Button";

// Last-resort boundary. Sources failing should never land here: adapters return
// "source unavailable" results that pages render in place.
const ErrorPage = ({ reset }: { error: Error & { digest?: string }; reset: () => void }) => (
  <div className="flex flex-col items-start gap-3 py-10">
    <h1 className="text-2xl font-bold text-ink">Something went wrong</h1>
    <p className="text-muted">This page couldn&apos;t load. Trying again usually fixes it.</p>
    <Button variant="contained" onClick={reset}>
      Try again
    </Button>
  </div>
);

export default ErrorPage;
