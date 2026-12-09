"use client";

// Picks the rendering tier (FR-T1) and mounts what that tier draws: the 3D world for High, Medium
// and Low, or the Lite backdrop (no WebGL). The 3D code (three, R3F) is loaded with import() only
// when a 3D tier is chosen, so it never counts toward the first-load budget (NFR-P2) and Lite
// devices never download it. Everything here is decoration: the story lives in the HTML panels.
import { lazy, Suspense, useEffect } from "react";
import { detectTier, tierFromSearch, type DeviceSignals } from "@/src/lib/tier";
import { useTier, useUiStore } from "@/src/store/ui";
import { LiteBackdrop } from "./LiteBackdrop";
import { WorldErrorBoundary } from "./WorldErrorBoundary";

const World = lazy(() => import("./World"));

export function DriveWorld() {
  const tier = useTier();

  useEffect(() => {
    if (useUiStore.getState().tier !== null) return; // already chosen (client navigation)
    const forced = tierFromSearch(window.location.search);
    if (forced) {
      useUiStore.getState().setTier(forced, true);
      return;
    }
    // Detection creates a WebGL context, and the first one on a page is slow (GPU process
    // start-up). Do it once the page has loaded and the browser is idle, so the 3D world never
    // competes with the first paint or hydration; the panels are readable meanwhile.
    return whenIdleAfterLoad(() => {
      if (useUiStore.getState().tier === null) {
        useUiStore.getState().setTier(detectTier(readSignals()));
      }
    });
  }, []);

  return (
    <div data-testid="drive-world" data-tier={tier ?? ""} aria-hidden="true">
      {tier === "lite" && <LiteBackdrop />}
      {tier !== null && tier !== "lite" && (
        <WorldErrorBoundary>
          <Suspense fallback={<LiteBackdrop />}>
            <World />
          </Suspense>
        </WorldErrorBoundary>
      )}
    </div>
  );
}

/** Runs `fn` after the load event, at the next idle moment (or within 2 s). Returns a cancel. */
function whenIdleAfterLoad(fn: () => void): () => void {
  let idleId: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const schedule = () => {
    if ("requestIdleCallback" in window) idleId = window.requestIdleCallback(fn, { timeout: 2000 });
    else timer = setTimeout(fn, 200);
  };
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
  return () => {
    window.removeEventListener("load", schedule);
    if (idleId !== undefined) window.cancelIdleCallback(idleId);
    clearTimeout(timer);
  };
}

interface NavigatorSignals {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
}

/** Reads the device signals for detectTier with a throwaway WebGL 2 context. */
function readSignals(): DeviceSignals {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false });
  let renderer: string | undefined;
  if (gl) {
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext(); // free it straight away
  }
  const nav = navigator as Navigator & NavigatorSignals;
  return {
    webgl2: gl !== null,
    renderer,
    deviceMemory: nav.deviceMemory,
    cores: nav.hardwareConcurrency,
    saveData: nav.connection?.saveData,
    effectiveType: nav.connection?.effectiveType,
    coarsePointer: window.matchMedia("(pointer: coarse)").matches,
  };
}
