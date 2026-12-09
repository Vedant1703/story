"use client";

// The 3D world's canvas (T2.1). Loaded lazily by DriveWorld for the High, Medium and Low tiers.
// - Tier settings (SRS 4.8) set the pixel-ratio cap and shadows. The canvas is NOT re-created on a
//   tier change (that would churn WebGL contexts); antialiasing stays as first created.
// - drei's PerformanceMonitor lowers the tier only on a sustained drop below the tier's floor
//   (FR-T2, NFR-P4), down to Lite, which unmounts this canvas. A ?tier= override is left alone.
// - A real WebGL context loss falls back to Lite without a crash (NFR-C2). R3F also forces a
//   context loss when it disposes the renderer on unmount; the listener is removed first, so a
//   deliberate teardown is not mistaken for a crash. WorldErrorBoundary catches anything else.
import { PerformanceMonitor } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { lowerTier, TIER_SETTINGS, type Tier } from "@/src/lib/tier";
import { useTier, useUiStore } from "@/src/store/ui";
import { Scene } from "./Scene";

/** Average fps below which a tier steps down (never steps up: no upper bound to cross). */
const FPS_FLOOR: Record<Exclude<Tier, "lite">, number> = { high: 45, medium: 45, low: 28 };

const downgrade = () => {
  const { tier, tierForced, downgradeTier } = useUiStore.getState();
  if (tier && tier !== "lite" && !tierForced) downgradeTier(lowerTier(tier));
};

export default function World() {
  const tier = useTier();
  // Antialias is fixed when the context is created: use the tier this canvas started with.
  const [antialias] = useState(() => {
    const first = useUiStore.getState().tier;
    return first !== null && first !== "lite" ? TIER_SETTINGS[first].antialias : true;
  });
  // A real context loss: listen on the wrapper in the capture phase (the event does not bubble,
  // but capture reaches ancestors), independent of R3F's own lifecycle. The listener goes when
  // this unmounts, before R3F's deferred dispose forces a context loss of its own.
  const wrapper = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wrapper.current;
    if (!el) return;
    const onLost = (event: Event) => {
      event.preventDefault();
      useUiStore.getState().downgradeTier("lite");
    };
    el.addEventListener("webglcontextlost", onLost, { capture: true });
    return () => el.removeEventListener("webglcontextlost", onLost, { capture: true });
  }, []);

  if (tier === null || tier === "lite") return null;
  const settings = TIER_SETTINGS[tier];

  return (
    <div ref={wrapper} className="fixed inset-0 -z-10" data-testid="world-canvas">
      <Canvas
        // flat: no tone mapping, so the palette colours render as designed (poster look).
        flat
        dpr={[1, settings.maxDpr]}
        shadows={settings.shadows}
        gl={{ antialias, powerPreference: "high-performance" }}
        camera={{ fov: 50, near: 0.5, far: 4000, position: [0, 30, 60] }}
      >
        <PerformanceMonitor
          // [floor, ∞): below the floor is a decline; there is no "incline" to flip-flop with.
          bounds={() => [FPS_FLOOR[tier], Number.POSITIVE_INFINITY]}
          onDecline={downgrade}
        />
        <Scene />
      </Canvas>
    </div>
  );
}
