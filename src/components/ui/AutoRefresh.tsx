"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Re-renders the page's server components on an interval while the tab is visible, so live
// results update without a reload. The data layer's cache decides how fresh each refresh is.
export const AutoRefresh = ({ everySeconds }: { everySeconds: number }) => {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, everySeconds * 1000);
    return () => clearInterval(timer);
  }, [router, everySeconds]);
  return null;
};
