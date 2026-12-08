"use client";

// Fades the stop panels by the drive store's stop weight. It subscribes outside React and writes
// styles directly, so scrolling causes no React renders (rule 5). Until the scroll layer first
// writes the store, the server-rendered panels stay as they are (all visible: the no-JS page).
//
// Keyboard: Tab can land on a link in a panel the car has not reached yet. The browser scrolls
// it into view, but not necessarily into the stop's park zone, so we finish the job and scroll to
// the stop: the car drives there and the panel fades in around the focused link.
import { useEffect } from "react";
import { overlayLook } from "@/src/lib/overlay";
import { useDriveStore } from "@/src/store/drive";
import { driveMap } from "../scroll/driveConfig";

export function OverlayFader() {
  useEffect(() => {
    const panels = [...document.querySelectorAll<HTMLElement>("[data-stop-panel]")];
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const shown = new Map<HTMLElement, number>(); // last weight applied, to skip unchanged panels

    const apply = (panel: HTMLElement, weight: number) => {
      if (shown.get(panel) === weight) return;
      shown.set(panel, weight);
      const look = overlayLook(weight, reducedMotion);
      panel.style.opacity = String(look.opacity);
      panel.style.transform = look.shift === 0 ? "" : `translateY(${look.shift}px)`;
      panel.style.pointerEvents = look.interactive ? "" : "none";
    };

    let lastStop: string | null | undefined;
    let lastWeight = -1;
    const unsubscribe = useDriveStore.subscribe(({ activeStop, stopWeight }) => {
      if (activeStop === lastStop && stopWeight === lastWeight) return;
      lastStop = activeStop;
      lastWeight = stopWeight;
      for (const panel of panels) {
        apply(panel, panel.dataset.stopPanel === activeStop ? stopWeight : 0);
      }
    });

    const onFocusIn = (event: FocusEvent) => {
      const panel = (event.target as Element | null)?.closest<HTMLElement>("[data-stop-panel]");
      if (!panel) return;
      const index = panels.indexOf(panel);
      const { activeStop, stopWeight } = useDriveStore.getState();
      if (index < 0 || (activeStop === panel.dataset.stopPanel && stopWeight === 1)) return;
      const limit = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo({ top: driveMap.pForStop(index) * limit, behavior: "instant" });
    };
    document.addEventListener("focusin", onFocusIn);

    return () => {
      unsubscribe();
      document.removeEventListener("focusin", onFocusIn);
    };
  }, []);

  return null;
}
