// The ?debug panel's pure helpers (T1.7, CLAUDE.md rule 11): when it is on, and an fps meter.

/**
 * `?debug` (or `?debug=1`, `?debug=true`) turns the panel on, in any build. `?debug=0` / `false`
 * and no flag keep it off, so production visitors never see it unless they ask for it.
 */
export function isDebugEnabled(search: string): boolean {
  const value = new URLSearchParams(search).get("debug");
  if (value === null) return false;
  return value === "" || value === "1" || value.toLowerCase() === "true";
}

/** Frames per second averaged over a sliding window of frame timestamps (ms). */
export function createFpsMeter(windowMs = 1000) {
  const times: number[] = [];
  return {
    /** Records a frame at `now` and returns the current average fps (0 until two frames). */
    tick(now: number): number {
      times.push(now);
      while (times.length > 2 && now - times[0]! > windowMs) times.shift();
      if (times.length < 2) return 0;
      return ((times.length - 1) * 1000) / (now - times[0]!);
    },
  };
}
