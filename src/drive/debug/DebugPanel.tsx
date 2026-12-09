"use client";

// The ?debug panel (T1.7, CLAUDE.md rule 11): live drive values and the drive-feel knobs, so
// Vedant can judge and tune the motion in the browser. Loaded only with ?debug (DebugLoader),
// so leva never reaches visitors' bundles. Values are polled by leva's monitors on their own
// interval: nothing here re-renders per frame.
import { Leva, button, folder, monitor, useControls } from "leva";
import { useEffect, useRef } from "react";
import { createFpsMeter } from "@/src/lib/debug";
import { useDriveStore } from "@/src/store/drive";
import { TUNING_DEFAULTS, useTuningStore, type Tuning } from "@/src/store/tuning";
import { useUiStore } from "@/src/store/ui";

const INTERVAL_MS = 100;

export default function DebugPanel() {
  const fps = useRef(0);
  useEffect(() => {
    const meter = createFpsMeter();
    let id = requestAnimationFrame(function loop(now) {
      fps.current = meter.tick(now);
      id = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const drive = useDriveStore.getState;
  useControls(
    "Drive",
    {
      p: monitor(() => drive().p.toFixed(4), { interval: INTERVAL_MS }),
      t: monitor(() => drive().t.toFixed(4), { interval: INTERVAL_MS }),
      stop: monitor(() => `${drive().activeStop ?? "—"} (${drive().stopWeight.toFixed(2)})`, {
        interval: INTERVAL_MS,
      }),
      visited: monitor(() => `${drive().visited.size} / 9`, { interval: 250 }),
      velocity: monitor(() => drive().velocity, { graph: true, interval: 50 }),
      fps: monitor(() => Math.round(fps.current), { graph: true, interval: 250 }),
      tier: monitor(() => useUiStore.getState().tier ?? "not detected (T2.1)", {
        interval: 500,
      }),
    },
    { order: 0 },
  );

  const tuning = useTuningStore.getState;
  const set = (partial: Partial<Tuning>) => tuning().setTuning(partial);
  const [, setControls] = useControls(
    "Feel",
    () => ({
      followSmoothTime: {
        label: "follow (s)",
        value: tuning().followSmoothTime,
        min: 0,
        max: 1.5,
        step: 0.01,
        onChange: (v: number) => set({ followSmoothTime: v }),
      },
      ease: {
        label: "stop ease",
        value: tuning().ease,
        min: 0,
        max: 1,
        step: 0.05,
        onChange: (v: number) => set({ ease: v }),
      },
      scroll: folder({
        lenisLerp: {
          label: "smoothing",
          value: tuning().lenisLerp,
          min: 0.02,
          max: 1,
          step: 0.01,
          onChange: (v: number) => set({ lenisLerp: v }),
        },
        wheelMultiplier: {
          label: "wheel ×",
          value: tuning().wheelMultiplier,
          min: 0.2,
          max: 3,
          step: 0.05,
          onChange: (v: number) => set({ wheelMultiplier: v }),
        },
        touchMultiplier: {
          label: "touch ×",
          value: tuning().touchMultiplier,
          min: 0.2,
          max: 3,
          step: 0.05,
          onChange: (v: number) => set({ touchMultiplier: v }),
        },
      }),
      "copy values": button(() => {
        const { followSmoothTime, ease, lenisLerp, wheelMultiplier, touchMultiplier } = tuning();
        const text = JSON.stringify(
          { followSmoothTime, ease, lenisLerp, wheelMultiplier, touchMultiplier },
          null,
          2,
        );
        void navigator.clipboard?.writeText(text);
        console.info("Switchbacks tuning:", text);
      }),
      reset: button(() => {
        tuning().resetTuning();
        setControls({ ...TUNING_DEFAULTS });
      }),
    }),
    { order: 1 },
  );

  return <Leva collapsed={false} titleBar={{ title: "Switchbacks ?debug" }} />;
}
