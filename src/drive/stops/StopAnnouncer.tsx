"use client";

// The drive's polite live region (NFR-A6): says "Stop 4 of 9: Checkpoint, Sentinel" once the car
// has stayed parked at a stop for a moment, never while scrolling past. Lines come from content
// (site.yaml `drive.announceStop`, filled on the server, keyed by stop id in road order).
// Writes textContent, no React renders.
import { useEffect, useRef } from "react";
import { ANNOUNCE_DELAY_MS, createAnnouncer } from "@/src/lib/overlay";
import { useDriveStore } from "@/src/store/drive";
import { driveMap } from "../scroll/driveConfig";

export function StopAnnouncer({ announcements }: { announcements: Record<string, string> }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // The stop the page opens on is not announced (its heading is read first anyway).
    const limit = document.documentElement.scrollHeight - window.innerHeight;
    const opening = driveMap.stopAt(limit > 0 ? window.scrollY / limit : 0);
    const openingStop =
      opening?.weight === 1 ? (Object.keys(announcements)[opening.index] ?? null) : null;
    const announcer = createAnnouncer(openingStop);
    let timer: ReturnType<typeof setTimeout> | undefined;

    const check = () => {
      const { activeStop, stopWeight } = useDriveStore.getState();
      const parked = stopWeight === 1 ? activeStop : null;
      const stop = announcer.update(parked, performance.now());
      if (stop) el.textContent = announcements[stop] ?? "";
      // The store goes quiet once the car is parked, so look again when the wait is over.
      clearTimeout(timer);
      if (announcer.waiting()) timer = setTimeout(check, ANNOUNCE_DELAY_MS + 20);
    };

    const unsubscribe = useDriveStore.subscribe((s, prev) => {
      if (s.activeStop !== prev.activeStop || s.stopWeight !== prev.stopWeight) check();
    });
    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, [announcements]);

  return (
    <p
      ref={ref}
      role="status"
      aria-live="polite"
      className="sr-only"
      data-testid="stop-announcer"
    />
  );
}
