"use client";

// The scroll layer (SRS 6): the only writer of the drive store's motion. One gsap.ticker
// callback per frame runs Lenis, maps scroll progress p to the car's target t (driveMap),
// smooths it with the spring and writes the store. It never sets React state (rule 5).
//
// GSAP and Lenis (~35 kB gzip) are loaded with import() after hydration, not in the first
// bundle (NFR-P2: < 150 kB before the 3D world). Until they arrive the page scrolls natively,
// and the driver then starts from wherever the visitor already is.
import { stops } from "#content";
import { useEffect } from "react";
import { stepSpring, type Spring } from "@/src/lib/smoothing";
import { useDriveStore } from "@/src/store/drive";
import { driveMap, FOLLOW_SMOOTH_TIME, SCROLL_VH_PER_STOP } from "./driveConfig";
import { registerScroller } from "./scrollControl";

export function ScrollDriver() {
  useEffect(() => {
    let stop = () => {};
    let cancelled = false;
    void startDriving().then((dispose) => {
      if (cancelled) dispose();
      else stop = dispose;
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, []);

  // The scroll length itself: one spacer, sized from the number of stops.
  return (
    <div
      aria-hidden="true"
      data-testid="drive-scroll-length"
      style={{ height: `${stops.length * SCROLL_VH_PER_STOP}vh` }}
    />
  );
}

/** Loads the scroll engine, starts the per-frame loop and returns a function that stops it. */
async function startDriving(): Promise<() => void> {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [{ default: gsap }, Lenis] = await Promise.all([
    import("gsap"),
    reducedMotion ? null : import("lenis").then((m) => m.default),
  ]);
  // Reduced motion (FR-T4): native scrolling and no follow animation; the car jumps.
  const lenis = Lenis ? new Lenis({ autoRaf: false }) : null;
  const smoothTime = reducedMotion ? 0 : FOLLOW_SMOOTH_TIME;

  const readP = () => {
    if (lenis) return lenis.limit > 0 ? lenis.progress : 0;
    const limit = document.documentElement.scrollHeight - window.innerHeight;
    return limit > 0 ? window.scrollY / limit : 0;
  };

  // Start where the page already is (e.g. the browser restored the scroll position),
  // instead of driving up from ignition.
  const startT = driveMap.tAt(readP());
  const spring: Spring = { value: startT, velocity: 0, target: startT };
  const drive = useDriveStore.getState();

  const tick = (time: number, deltaMs: number) => {
    lenis?.raf(time * 1000);
    const p = readP();
    stepSpring(spring, driveMap.tAt(p), smoothTime, deltaMs / 1000);
    drive.setMotion(p, spring.value, spring.velocity);

    const hit = driveMap.stopAt(p);
    const stop = hit ? stops[hit.index]! : null;
    drive.setStop(stop?.id ?? null, hit?.weight ?? 0);
    if (stop && hit!.weight === 1) drive.markVisited(stop.id);
  };

  gsap.ticker.lagSmoothing(0); // one clock, no catch-up jumps after a stall
  gsap.ticker.add(tick);
  // Programmatic moves (keyboard, deep links...) glide through Lenis instead of fighting it.
  const unregister = lenis
    ? registerScroller((top, { immediate }) => lenis.scrollTo(top, { immediate, force: true }))
    : () => {};
  return () => {
    unregister();
    gsap.ticker.remove(tick);
    lenis?.destroy();
  };
}
