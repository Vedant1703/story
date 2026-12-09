"use client";

// Text readout of the drive store. Hidden unless ?debug is on (the leva panel then shows the
// same values); its data-* attributes always give E2E tests exact values. It subscribes outside
// React and writes textContent, so it costs no React renders per frame.
import { stops } from "#content";
import { useEffect, useRef } from "react";
import { isDebugEnabled } from "@/src/lib/debug";
import { useDriveStore } from "@/src/store/drive";

const STOP_NAME_WIDTH = Math.max(...stops.map((s) => s.id.length));

export function DriveReadout() {
  const ref = useRef<HTMLOutputElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.hidden = !isDebugEnabled(window.location.search);
    const render = () => {
      const s = useDriveStore.getState();
      el.dataset.p = String(s.p);
      el.dataset.t = String(s.t);
      el.dataset.stop = s.activeStop ?? "";
      el.dataset.weight = String(s.stopWeight);
      el.dataset.visited = String(s.visited.size);
      // Every field has a fixed width, so the (monospace) box never changes size while
      // scrolling: a growing right-anchored box was the only layout shift (CLS) on the page.
      const v = `${s.velocity < 0 ? "-" : "+"}${Math.min(Math.abs(s.velocity), 9.999).toFixed(3)}`;
      el.textContent =
        `p ${s.p.toFixed(4)} · t ${s.t.toFixed(4)} · v ${v}/s · ` +
        `stop ${(s.activeStop ?? "—").padEnd(STOP_NAME_WIDTH)} (${s.stopWeight.toFixed(2)}) · ` +
        `visited ${s.visited.size}/${stops.length}`;
    };
    render();
    return useDriveStore.subscribe(render);
  }, []);

  return (
    <output
      ref={ref}
      hidden
      data-testid="drive-readout"
      className="fixed inset-x-2 bottom-2 rounded bg-neutral-900/85 px-3 py-2 font-mono text-xs whitespace-pre-wrap text-white tabular-nums sm:inset-x-auto sm:right-4 sm:bottom-4 sm:whitespace-pre"
    />
  );
}
