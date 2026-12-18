"use client";

import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Popper from "@mui/material/Popper";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";

import {
  boxToViewBox,
  FULL_VIEW,
  interpolateBox,
  strokeScale,
  zoomBoxFor,
  type Box,
} from "@/components/map/map-zoom.ts";
import { nextShapeId, tabStopId } from "@/components/map/map-focus.ts";
import { FILL_CLASS, type LegendItem, type ShapeStyle, type Tone } from "@/components/map/tones.ts";
import { RaceDetailCard } from "@/components/races/RaceDetailCard.tsx";
import type { MapShape } from "@/lib/geo/state-shapes.ts";
import type { RaceDetail } from "@/lib/races/race-detail.ts";

type Props = {
  title: string;
  shapes: readonly MapShape[];
  styles: Readonly<Record<string, ShapeStyle>>;
  fallback: ShapeStyle;
  // Races drawn on each shape (a state can hold a regular and a special race).
  races: Readonly<Record<string, readonly RaceDetail[]>>;
  legend: readonly LegendItem[];
  // State outlines over district maps, and per-state boxes to zoom into.
  borders?: string;
  zoomBounds?: Readonly<Record<string, Box>>;
  // Id of the race list below the map, which the skip link jumps to.
  listId: string;
};

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Smoothly animates the view box between zoom targets (instantly with reduced motion).
const useAnimatedBox = (target: Box): Box => {
  const [box, setBox] = useState<Box>(target);
  const from = useRef<Box>(target);
  useEffect(() => {
    if (prefersReducedMotion()) {
      from.current = target;
      const jump = requestAnimationFrame(() => setBox(target));
      return () => cancelAnimationFrame(jump);
    }
    const start = performance.now();
    const origin = from.current;
    let frame = requestAnimationFrame(function step(now) {
      const t = (now - start) / 450;
      const next = interpolateBox(origin, target, t);
      from.current = next;
      setBox(next);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return box;
};

const stateOf = (shapeId: string) => shapeId.slice(0, 2);

// The interactive results map: hover for a quick read, click or press Enter for the full race,
// filter by status from the legend, and (for district maps) zoom into a state. The map is one tab
// stop (arrow keys move between shapes), and a skip link jumps past it to the full race list.
export const ResultsMap = ({
  title,
  shapes,
  styles,
  fallback,
  races,
  legend,
  borders,
  zoomBounds,
  listId,
}: Props) => {
  const [hovered, setHovered] = useState<{ id: string; x: number; y: number } | undefined>(
    undefined,
  );
  const [selected, setSelected] = useState<string | undefined>(undefined);
  const [zoomState, setZoomState] = useState<string | undefined>(undefined);
  const [highlight, setHighlight] = useState<Tone | undefined>(undefined);
  const [lastFocused, setLastFocused] = useState<string | undefined>(undefined);
  const svgRef = useRef<SVGSVGElement>(null);

  const zoomTarget = useMemo<Box>(() => {
    const bounds = zoomState === undefined ? undefined : zoomBounds?.[zoomState];
    return bounds === undefined ? FULL_VIEW : zoomBoxFor(bounds);
  }, [zoomState, zoomBounds]);
  const box = useAnimatedBox(zoomTarget);
  const scale = strokeScale(box);

  const select = (id: string) => {
    setSelected(id);
    if (zoomBounds !== undefined) setZoomState(stateOf(id));
  };

  const isDimmed = (id: string) => {
    const style = styles[id] ?? fallback;
    const outsideZoom = zoomState !== undefined && stateOf(id) !== zoomState;
    return (highlight !== undefined && style.tone !== highlight) || outsideZoom;
  };
  const reachable = shapes.map((shape) => shape.id).filter((id) => !isDimmed(id));
  const tabStop = tabStopId(reachable, lastFocused);

  const onShapeKey = (id: string) => (event: KeyboardEvent) => {
    const next = nextShapeId(reachable, id, event.key);
    if (next === undefined) return;
    event.preventDefault();
    setLastFocused(next);
    svgRef.current?.querySelector<SVGAElement>(`[data-shape-id="${next}"]`)?.focus();
  };

  const onHover = (id: string) => (event: MouseEvent) =>
    setHovered({ id, x: event.clientX, y: event.clientY });

  const hoveredStyle = hovered === undefined ? undefined : (styles[hovered.id] ?? fallback);
  const hoveredRaces = hovered === undefined ? [] : (races[hovered.id] ?? []);
  const selectedRaces = selected === undefined ? [] : (races[selected] ?? []);
  const selectedName = shapes.find((shape) => shape.id === selected)?.name;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="flex flex-col gap-3 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ToggleButtonGroup
            exclusive
            size="small"
            value={highlight ?? "all"}
            aria-label="Highlight on the map"
            onChange={(_event, value: unknown) => {
              const tone = legend.find((item) => item.tone === value)?.tone;
              setHighlight(tone);
            }}
            className="flex-wrap bg-surface"
          >
            <ToggleButton value="all" className="px-3 normal-case">
              All
            </ToggleButton>
            {legend.map((item) => (
              <ToggleButton key={item.tone} value={item.tone} className="gap-2 px-3 normal-case">
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                  <rect
                    width="16"
                    height="16"
                    rx="3"
                    className={`${FILL_CLASS[item.tone]} stroke-line`}
                  />
                  {item.hatched === true && (
                    <path
                      d="M-2 6 6 -2 M-2 14 14 -2 M6 18 18 6"
                      className="stroke-map-edge"
                      strokeWidth="2"
                    />
                  )}
                </svg>
                {item.label}
                {item.count === undefined ? "" : ` (${item.count})`}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          {zoomState !== undefined && (
            <Button size="small" variant="outlined" onClick={() => setZoomState(undefined)}>
              Show the whole country
            </Button>
          )}
        </div>

        <a
          href={`#${listId}`}
          className="sr-only focus:not-sr-only focus:self-start focus:rounded-card focus:bg-surface focus:px-3 focus:py-2 focus:text-accent focus:underline"
        >
          Skip the map to the list of races
        </a>
        <div className="overflow-hidden rounded-card border border-line bg-surface">
          <svg
            ref={svgRef}
            viewBox={boxToViewBox(box)}
            aria-labelledby="results-map-title"
            className="block h-auto w-full touch-manipulation"
            onMouseLeave={() => setHovered(undefined)}
          >
            <title id="results-map-title">{title}</title>
            <defs>
              <pattern
                id="hatch"
                width={6 * scale}
                height={6 * scale}
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect width={6 * scale} height={6 * scale} className={FILL_CLASS.uncalled} />
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2={6 * scale}
                  className="stroke-map-edge"
                  strokeWidth={2.5 * scale}
                />
              </pattern>
            </defs>
            {shapes.map((shape) => {
              const style = styles[shape.id] ?? fallback;
              // Fade by legend highlight, and fade other states while zoomed into one.
              const dimmed = isDimmed(shape.id);
              const isSelected = shape.id === selected;
              return (
                <a
                  key={shape.id}
                  href={`#race-${shape.id}`}
                  aria-label={style.label}
                  aria-current={isSelected ? "true" : undefined}
                  data-shape-id={shape.id}
                  tabIndex={shape.id === tabStop ? 0 : -1}
                  onKeyDown={onShapeKey(shape.id)}
                  onClick={(event) => {
                    event.preventDefault();
                    select(shape.id);
                  }}
                  onMouseMove={onHover(shape.id)}
                  onFocus={() => {
                    setHovered(undefined);
                    setLastFocused(shape.id);
                  }}
                  className="cursor-pointer"
                >
                  <path
                    d={shape.d}
                    // Hatched shapes take their grey from the pattern itself: one path per shape.
                    {...(style.pattern === "hatch" && !dimmed ? { fill: "url(#hatch)" } : {})}
                    className={`${style.pattern === "hatch" && !dimmed ? "" : FILL_CLASS[style.tone]} stroke-map-edge transition-opacity duration-200 motion-reduce:transition-none ${dimmed ? "opacity-20" : ""}`}
                    strokeWidth={0.8 * scale}
                  />
                </a>
              );
            })}
            {borders !== undefined && (
              <path
                d={borders}
                className="pointer-events-none fill-none stroke-map-edge"
                strokeWidth={1.6 * scale}
              />
            )}
            {selected !== undefined && (
              <path
                d={shapes.find((shape) => shape.id === selected)?.d ?? ""}
                className="pointer-events-none fill-none stroke-ink"
                strokeWidth={2.5 * scale}
              />
            )}
          </svg>
        </div>
        <p className="text-sm text-muted">
          Hover for a quick look. Click, tap or press Enter on a{" "}
          {zoomBounds === undefined ? "state" : "district"} for the full race
          {zoomBounds === undefined ? "" : "; the map zooms into its state"}. With a keyboard, tab
          to the map and use the arrow keys to move between{" "}
          {zoomBounds === undefined ? "states" : "districts"}.
        </p>
      </div>

      <aside
        aria-live="polite"
        aria-label="Selected race"
        className="rounded-card border border-line bg-surface p-5"
      >
        {selectedRaces.length === 0 ? (
          <div className="flex flex-col gap-2">
            <h2 className="text-lg font-semibold text-ink">{selectedName ?? "Pick a race"}</h2>
            <p className="text-sm text-muted">
              {selectedName === undefined
                ? "Select a state or district on the map to see every candidate's share of the vote counted so far."
                : "No race here this year."}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {selectedRaces.map((race) => (
              <RaceDetailCard key={race.id} race={race} />
            ))}
          </div>
        )}
      </aside>

      <Popper
        open={hovered !== undefined}
        anchorEl={
          hovered === undefined
            ? null
            : {
                getBoundingClientRect: () =>
                  DOMRect.fromRect({ x: hovered.x, y: hovered.y, width: 0, height: 0 }),
              }
        }
        placement="top"
        modifiers={[{ name: "offset", options: { offset: [0, 14] } }]}
        className="pointer-events-none z-50"
      >
        <Paper
          variant="outlined"
          className="max-w-xs border-line bg-surface p-3 text-sm shadow-raised"
        >
          <p className="font-semibold text-ink">{hoveredStyle?.label.split(". ")[0] ?? ""}</p>
          {hoveredRaces.length === 0 ? (
            <p className="text-muted">No race this year</p>
          ) : (
            hoveredRaces.map((race) => {
              const [first, second] = race.candidates;
              return (
                <div key={race.id} className="mt-1">
                  <p className="text-muted">{race.statusText}</p>
                  {[first, second].map(
                    (candidate) =>
                      candidate !== undefined && (
                        <p key={candidate.name} className="flex justify-between gap-4 text-ink">
                          <span>
                            {candidate.winner ? "✓ " : ""}
                            {candidate.name} ({candidate.partyLabel.slice(0, 1)})
                          </span>
                          <span className="tabular-nums">
                            {candidate.percent === undefined
                              ? "–"
                              : `${candidate.percent.toFixed(1)}%`}
                          </span>
                        </p>
                      ),
                  )}
                </div>
              );
            })
          )}
        </Paper>
      </Popper>
    </div>
  );
};
