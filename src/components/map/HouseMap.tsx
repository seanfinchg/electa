"use client";

import Skeleton from "@mui/material/Skeleton";
import { useEffect, useMemo, useState, type ComponentProps } from "react";

import { ResultsMap } from "@/components/map/ResultsMap.tsx";
import { buildDistrictMap, HOUSE_GEOMETRY_URL } from "@/lib/geo/district-shapes.ts";

type Props = Omit<ComponentProps<typeof ResultsMap>, "shapes" | "borders" | "zoomBounds">;

type Geometry =
  | { status: "loading" }
  | { status: "ready"; topology: unknown }
  | { status: "failed" };

// The House map loads its district geometry as a cached static file and draws it in the browser,
// which keeps the page itself small. Everything else is the shared ResultsMap.
export const HouseMap = (props: Props) => {
  const [geometry, setGeometry] = useState<Geometry>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    fetch(HOUSE_GEOMETRY_URL, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const topology: unknown = await response.json();
        setGeometry({ status: "ready", topology });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setGeometry({ status: "failed" });
        return error;
      });
    return () => controller.abort();
  }, []);

  const map = useMemo(
    () => (geometry.status === "ready" ? buildDistrictMap(geometry.topology) : undefined),
    [geometry],
  );

  if (geometry.status === "failed") {
    return (
      <p className="rounded-card border border-line bg-surface-2 p-4 text-muted">
        The district map couldn&apos;t load. The full list of House races is below.
      </p>
    );
  }
  if (map === undefined) {
    return (
      <div className="flex flex-col gap-2" aria-busy="true">
        <Skeleton variant="rounded" className="aspect-video h-auto w-full lg:w-2/3" />
        <p className="text-sm text-muted">Loading the district map…</p>
      </div>
    );
  }
  return (
    <ResultsMap
      {...props}
      shapes={map.districts}
      borders={map.stateBorders}
      zoomBounds={map.stateBounds}
    />
  );
};
