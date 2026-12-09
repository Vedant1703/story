// Tuning store: drive-feel values that Vedant tunes live in the ?debug panel (CLAUDE.md rule 11).
// The scroll layer reads it with getState() every frame / subscribes to it; nothing re-renders.
// The defaults are the shipped values: once a value is agreed, change it in TUNING_DEFAULTS.
import { create } from "zustand";

export interface Tuning {
  /** How quickly the car catches up with the scroll, in seconds (spring smooth time). */
  followSmoothTime: number;
  /** Between stops: 0 = constant speed, 1 = ease out of and into each stop. */
  ease: number;
  /** Lenis smoothing per frame: lower glides longer, 1 = no smoothing. */
  lenisLerp: number;
  /** Lenis wheel speed multiplier (1 = the browser's own wheel distance). */
  wheelMultiplier: number;
  /** Lenis touch speed multiplier. */
  touchMultiplier: number;
}

export const TUNING_DEFAULTS: Readonly<Tuning> = {
  followSmoothTime: 0.35,
  ease: 1,
  lenisLerp: 0.1,
  wheelMultiplier: 1,
  touchMultiplier: 1,
};

export interface TuningActions {
  setTuning(partial: Partial<Tuning>): void;
  resetTuning(): void;
}

export const useTuningStore = create<Tuning & TuningActions>()((set) => ({
  ...TUNING_DEFAULTS,
  setTuning(partial) {
    const clean: Partial<Tuning> = {};
    for (const [key, value] of Object.entries(partial) as [keyof Tuning, number][]) {
      if (Number.isFinite(value)) clean[key] = value;
    }
    set(clean);
  },
  resetTuning() {
    set({ ...TUNING_DEFAULTS });
  },
}));
