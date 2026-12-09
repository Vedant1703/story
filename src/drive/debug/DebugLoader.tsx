"use client";

// Loads the ?debug panel on demand (T1.7). Without the flag nothing is downloaded: leva and the
// panel live in their own chunk, outside the first-load budget (NFR-P2).
import { useEffect, useState, type ComponentType } from "react";
import { isDebugEnabled } from "@/src/lib/debug";

export function DebugLoader() {
  const [Panel, setPanel] = useState<ComponentType | null>(null);

  useEffect(() => {
    if (!isDebugEnabled(window.location.search)) return;
    let cancelled = false;
    void import("./DebugPanel").then((m) => {
      if (!cancelled) setPanel(() => m.default);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return Panel ? <Panel /> : null;
}
