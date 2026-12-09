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
import { createDriveMap } from "@/src/lib/driveMap";
import { stepSpring, type Spring } from "@/src/lib/smoothing";
import { useDriveStore } from "@/src/store/drive";
import { useTuningStore } from "@/src/store/tuning";
import { driveMap, SCROLL_VH_PER_STOP } from "./driveConfig";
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
  const tuning = useTuningStore.getState;

  // Reduced motion (FR-T4): native scrolling and no follow animation; the car jumps.
  // Lenis copies the wheel/touch multipliers when it is created, so changing them in the
  // ?debug panel makes a new instance (debug only; visitors never change them).
  const createLenis = () => {
    if (!Lenis) return null;
    const { lenisLerp, wheelMultiplier, touchMultiplier } = tuning();
    return new Lenis({ autoRaf: false, lerp: lenisLerp, wheelMultiplier, touchMultiplier });
  };
  let lenis = createLenis();

  // The drive map with the tuned ease (park zones and stop weights do not depend on it).
  let map = tuning().ease === 1 ? driveMap : createDriveMap(stops, { ease: tuning().ease });

  const readP = () => {
    if (lenis) return lenis.limit > 0 ? lenis.progress : 0;
    const limit = document.documentElement.scrollHeight - window.innerHeight;
    return limit > 0 ? window.scrollY / limit : 0;
  };

  // Start where the page already is (e.g. the browser restored the scroll position),
  // instead of driving up from ignition.
  const startT = map.tAt(readP());
  const spring: Spring = { value: startT, velocity: 0, target: startT };
  const drive = useDriveStore.getState();

  const tick = (time: number, deltaMs: number) => {
    lenis?.raf(time * 1000);
    const p = readP();
    const smoothTime = reducedMotion ? 0 : tuning().followSmoothTime;
    stepSpring(spring, map.tAt(p), smoothTime, deltaMs / 1000);
    drive.setMotion(p, spring.value, spring.velocity);

    const hit = map.stopAt(p);
    const stop = hit ? stops[hit.index]! : null;
    drive.setStop(stop?.id ?? null, hit?.weight ?? 0);
    if (stop && hit!.weight === 1) drive.markVisited(stop.id);
  };

  gsap.ticker.lagSmoothing(0); // one clock, no catch-up jumps after a stall
  gsap.ticker.add(tick);
  // Programmatic moves (keyboard, deep links...) glide through Lenis instead of fighting it.
  const unregister = registerScroller((top, { immediate }) => {
    if (lenis) lenis.scrollTo(top, { immediate, force: true });
    else window.scrollTo({ top, behavior: "instant" });
  });

  const unsubscribeTuning = useTuningStore.subscribe((next, prev) => {
    if (next.ease !== prev.ease) map = createDriveMap(stops, { ease: next.ease });
    if (!lenis) return;
    if (
      next.wheelMultiplier !== prev.wheelMultiplier ||
      next.touchMultiplier !== prev.touchMultiplier
    ) {
      lenis.destroy();
      lenis = createLenis();
    } else if (next.lenisLerp !== prev.lenisLerp) {
      lenis.options.lerp = next.lenisLerp;
    }
  });

  return () => {
    unsubscribeTuning();
    unregister();
    gsap.ticker.remove(tick);
    lenis?.destroy();
  };
}
