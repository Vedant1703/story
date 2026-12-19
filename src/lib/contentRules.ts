// Cross-collection content rules (SRS 3.5, 6.2). Pure functions so they can be unit-tested;
// velite.config.ts runs them in its `prepare` hook and fails the build on any problem.
import { KICKER_PATTERN } from "./overlay";

export const STOP_IDS = [
  "ignition",
  "learner",
  "town",
  "checkpoint",
  "crossroads",
  "dhaba",
  "toll",
  "rally",
  "summit",
] as const;
export type StopId = (typeof STOP_IDS)[number];

export const PLACEHOLDER = "TODO(content)";
export const STONES_MIN = 7;
export const STONES_MAX = 12;

interface StopLike {
  id: string;
  index: number;
  /** id of the route control point the stop sits on (content/route.yaml). */
  anchor: string;
  /** "Stop 03 · Checkpoint": the place name is read out by the live region (overlay.ts). */
  kicker?: string;
  projectSlug?: string;
}
interface WithId {
  id: string;
}
interface PhotoLike extends WithId {
  stopId?: string;
}
interface ProjectLike {
  slug: string;
}

export interface ContentSet {
  route: { points: WithId[] };
  stops: StopLike[];
  stones: WithId[];
  signs: WithId[];
  photos: PhotoLike[];
  projects: ProjectLike[];
  /** /highway's project list (optional so older fixtures stay valid). */
  highway?: { work: { projects: { slug: string }[] } };
}

/** Returns human-readable problems; an empty array means the content is valid. */
export function checkContent(c: ContentSet): string[] {
  const problems: string[] = [];

  // Route: unique point ids; stops anchor to them.
  const pointIndex = new Map(c.route.points.map((p, i) => [p.id, i]));
  problems.push(
    ...duplicates(
      "route.yaml",
      c.route.points.map((p) => p.id),
    ),
  );

  // Stops: exactly the nine, in road order.
  if (c.stops.length !== STOP_IDS.length) {
    problems.push(`stops.yaml: expected ${STOP_IDS.length} stops, found ${c.stops.length}`);
  }
  const byIndex = [...c.stops].sort((a, b) => a.index - b.index);
  byIndex.forEach((stop, i) => {
    if (stop.index !== i) {
      problems.push(
        `stops.yaml › ${stop.id}: index ${stop.index} is out of sequence (expected ${i})`,
      );
    }
    const at = pointIndex.get(stop.anchor);
    if (at === undefined) {
      problems.push(
        `stops.yaml › ${stop.id}: anchor "${stop.anchor}" is not a point id in route.yaml`,
      );
      return;
    }
    const prev = byIndex[i - 1];
    const prevAt = prev && pointIndex.get(prev.anchor);
    if (prev && prevAt !== undefined && at <= prevAt) {
      problems.push(
        `stops.yaml › ${stop.id}: anchor "${stop.anchor}" must come after ${prev.id}'s anchor "${prev.anchor}" in route.yaml (stops follow the road)`,
      );
    }
  });
  const first = c.route.points[0]?.id;
  const last = c.route.points.at(-1)?.id;
  const ignition = c.stops.find((s) => s.id === "ignition");
  const summit = c.stops.find((s) => s.id === "summit");
  if (ignition && first && ignition.anchor !== first) {
    problems.push(`stops.yaml › ignition: anchor must be the first route point "${first}"`);
  }
  if (summit && last && summit.anchor !== last) {
    problems.push(`stops.yaml › summit: anchor must be the last route point "${last}"`);
  }
  for (const id of STOP_IDS) {
    if (!c.stops.some((s) => s.id === id)) problems.push(`stops.yaml: missing stop "${id}"`);
  }
  for (const stop of c.stops) {
    if (stop.kicker === undefined) continue;
    const match = KICKER_PATTERN.exec(stop.kicker);
    const number = String(stop.index).padStart(2, "0");
    if (!match || !stop.kicker.startsWith(`Stop ${number} · `)) {
      problems.push(
        `stops.yaml › ${stop.id}: kicker "${stop.kicker}" must look like "Stop ${number} · Place name"`,
      );
    }
  }

  // Unique ids per collection.
  problems.push(
    ...duplicates(
      "stops.yaml",
      c.stops.map((s) => s.id),
    ),
  );
  problems.push(
    ...duplicates(
      "stones.yaml",
      c.stones.map((s) => s.id),
    ),
  );
  problems.push(
    ...duplicates(
      "signs.yaml",
      c.signs.map((s) => s.id),
    ),
  );
  problems.push(
    ...duplicates(
      "photos.yaml",
      c.photos.map((p) => p.id),
    ),
  );
  problems.push(
    ...duplicates(
      "projects/",
      c.projects.map((p) => p.slug),
    ),
  );

  // Stones: 7-12 along the road (FR-P1).
  if (c.stones.length < STONES_MIN || c.stones.length > STONES_MAX) {
    problems.push(
      `stones.yaml: expected ${STONES_MIN}-${STONES_MAX} milestone stones, found ${c.stones.length}`,
    );
  }

  // References must resolve.
  const slugs = new Set(c.projects.map((p) => p.slug));
  for (const stop of c.stops) {
    if (stop.projectSlug && !slugs.has(stop.projectSlug)) {
      problems.push(
        `stops.yaml › ${stop.id}: projectSlug "${stop.projectSlug}" has no matching content/projects/${stop.projectSlug}.mdx`,
      );
    }
  }
  for (const { slug } of c.highway?.work.projects ?? []) {
    if (!slugs.has(slug)) {
      problems.push(
        `highway.yaml › work: project "${slug}" has no matching content/projects/${slug}.mdx`,
      );
    }
  }
  const stopIds = new Set(c.stops.map((s) => s.id));
  for (const photo of c.photos) {
    if (photo.stopId && !stopIds.has(photo.stopId)) {
      problems.push(`photos.yaml › ${photo.id}: stopId "${photo.stopId}" is not a known stop`);
    }
  }

  return problems;
}

function duplicates(file: string, ids: string[]): string[] {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const id of ids) (seen.has(id) ? dupes : seen).add(id);
  return [...dupes].map((id) => `${file}: duplicate id "${id}"`);
}

/** Lists every field still holding the TODO(content) placeholder, e.g. `stones › peaks › story`. */
export function findPlaceholders(collections: Record<string, unknown>): string[] {
  const found: string[] = [];
  const walk = (value: unknown, path: string[]) => {
    if (typeof value === "string") {
      if (value.includes(PLACEHOLDER)) found.push(path.join(" › "));
    } else if (Array.isArray(value)) {
      value.forEach((item, i) => walk(item, [...path, labelFor(item, i)]));
    } else if (value && typeof value === "object") {
      for (const [key, v] of Object.entries(value)) walk(v, [...path, key]);
    }
  };
  for (const [name, value] of Object.entries(collections)) walk(value, [name]);
  return found;
}

function labelFor(item: unknown, i: number): string {
  if (item && typeof item === "object") {
    const rec = item as Record<string, unknown>;
    for (const key of ["id", "slug", "label"]) {
      if (typeof rec[key] === "string") return rec[key];
    }
  }
  return String(i);
}
