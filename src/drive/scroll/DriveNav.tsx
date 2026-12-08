"use client";

// Stop navigation without a mouse (NFR-A2) and the URL side of the drive (FR-D7, FR-D8):
// - Arrow keys / Page Up-Down / Home / End drive to the previous, next, first or last stop.
// - /drive#stop-05 opens at the dhaba; changing the hash drives there.
// - As the car parks, the hash follows with replaceState (no history spam), and the scroll
//   position is kept in history.state, so Back from a project page returns to the same place.
// No React state: listeners and a store subscription only.
import { stops } from "#content";
import { useEffect } from "react";
import {
  isTypingTarget,
  stopAnchorId,
  navActionForKey,
  stopHash,
  stopIndexFromHash,
  targetStop,
} from "@/src/lib/stopNav";
import { useDriveStore } from "@/src/store/drive";
import { driveMap } from "./driveConfig";
import { currentProgress, scrollToProgress, scrollToStop } from "./scrollControl";

/** Key in history.state that remembers the scroll progress of this history entry. */
const STATE_KEY = "switchbacksDriveP";
const SAVE_EVERY_MS = 400;
/** How long a keyboard glide is treated as "still heading there" (Lenis glides take ~1 s). */
const GLIDE_MS = 1200;

export function DriveNav() {
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // 1. Where to open: a deep link wins, then this history entry's saved position.
    const linked = stopIndexFromHash(window.location.hash, stops.length);
    const saved = (window.history.state as Record<string, unknown> | null)?.[STATE_KEY];
    if (linked !== null) scrollToStop(linked, { immediate: true });
    else if (typeof saved === "number" && Number.isFinite(saved)) {
      scrollToProgress(saved, { immediate: true });
    }

    // 2. Keyboard. Presses during a glide count from where the car is heading, so pressing
    // ArrowDown three times quickly drives three stops, not one.
    let heading: { index: number; until: number } | null = null;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || isTypingTarget(document.activeElement)) return;
      const action = navActionForKey(event);
      if (!action) return;
      event.preventDefault();
      const now = performance.now();
      const from =
        heading && now < heading.until ? driveMap.pForStop(heading.index) : currentProgress();
      const i = targetStop(action, from, driveMap, stops.length);
      heading = { index: i, until: now + GLIDE_MS };
      scrollToStop(i, { immediate: reducedMotion });
      // Move focus with the car, so Tab and the screen reader continue from the new stop
      // instead of from a panel that has just faded out.
      document.getElementById(stopAnchorId(i))?.focus({ preventScroll: true });
    };

    // 3. Hash changes after load (a link to #stop-03 on the page, or typed in the URL bar).
    const onHashChange = () => {
      const i = stopIndexFromHash(window.location.hash, stops.length);
      if (i !== null) scrollToStop(i, { immediate: reducedMotion });
    };

    // 4. Keep the URL and history entry in step with the drive.
    let lastSave = 0;
    let saveTimer: ReturnType<typeof setTimeout> | undefined;
    const save = () => {
      clearTimeout(saveTimer);
      saveTimer = undefined;
      lastSave = performance.now();
      const { activeStop, stopWeight } = useDriveStore.getState();
      const parkedIndex = stopWeight === 1 ? stops.findIndex((s) => s.id === activeStop) : -1;
      const url = new URL(window.location.href);
      if (parkedIndex > 0) url.hash = stopHash(parkedIndex);
      else if (parkedIndex === 0) url.hash = "";
      const state = { ...(window.history.state as object | null), [STATE_KEY]: currentProgress() };
      window.history.replaceState(state, "", url);
    };
    const scheduleSave = () => {
      if (saveTimer !== undefined) return;
      const wait = Math.max(0, SAVE_EVERY_MS - (performance.now() - lastSave));
      saveTimer = setTimeout(save, wait);
    };
    const unsubscribe = useDriveStore.subscribe((s, prev) => {
      if (s.p !== prev.p || s.activeStop !== prev.activeStop || s.stopWeight !== prev.stopWeight) {
        scheduleSave();
      }
    });
    const onPageHide = () => save();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      unsubscribe();
      clearTimeout(saveTimer);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, []);

  return null;
}
