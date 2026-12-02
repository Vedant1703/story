// Drive store: the single source of truth for where the car is (SRS 6, CLAUDE.md rule 5).
// Only the scroll layer (and keyboard/map/deep links) write it. React components read it through
// the selector hooks below; per-frame code (useFrame, gsap.ticker) reads useDriveStore.getState()
// and never subscribes, so scrolling never re-renders React.
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type { StopId } from "@/src/lib/contentRules";

export interface DriveState {
  /** Scroll progress 0..1. */
  p: number;
  /** Road fraction 0..1 (smoothed from p). */
  t: number;
  /** Change of t per second. */
  velocity: number;
  activeStop: StopId | null;
  /** How fully the active stop is shown, 0..1. */
  stopWeight: number;
  /** Stops reached during this visit. Replaced (never mutated) when it changes. */
  visited: ReadonlySet<StopId>;
}

export interface DriveActions {
  /** Called every frame by the scroll layer: one store update for all three values. */
  setMotion(p: number, t: number, velocity: number): void;
  setStop(id: StopId | null, weight: number): void;
  markVisited(id: StopId): void;
  reset(): void;
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

const initial: DriveState = {
  p: 0,
  t: 0,
  velocity: 0,
  activeStop: null,
  stopWeight: 0,
  visited: new Set(),
};

export const useDriveStore = create<DriveState & DriveActions>()(
  subscribeWithSelector((set, get) => ({
    ...initial,
    setMotion(p, t, velocity) {
      if (!Number.isFinite(p) || !Number.isFinite(t) || !Number.isFinite(velocity)) return;
      set({ p: clamp01(p), t: clamp01(t), velocity });
    },
    setStop(id, weight) {
      const stopWeight = id === null || !Number.isFinite(weight) ? 0 : clamp01(weight);
      const s = get();
      if (s.activeStop === id && s.stopWeight === stopWeight) return;
      set({ activeStop: id, stopWeight });
    },
    markVisited(id) {
      const { visited } = get();
      if (visited.has(id)) return; // same Set: subscribers to `visited` are not notified
      set({ visited: new Set([...visited, id]) });
    },
    reset() {
      set({ ...initial, visited: new Set() });
    },
  })),
);

// Selector hooks for React components. Each subscribes to one value only.
export const useActiveStop = () => useDriveStore((s) => s.activeStop);
export const useStopWeight = () => useDriveStore((s) => s.stopWeight);
export const useVisited = () => useDriveStore((s) => s.visited);
export const useVisitedCount = () => useDriveStore((s) => s.visited.size);
