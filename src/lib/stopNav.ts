// Stop navigation (NFR-A2, FR-D7, FR-D8): keys to actions, hash deep links and which stop is
// "next" from any scroll position. Pure, so it is unit-tested; the DriveNav component wires it up.

import type { DriveMap } from "./driveMap";

/** Deep-link id and hash for stop i: "stop-05" / "#stop-05". */
export const stopAnchorId = (index: number) => `stop-${String(index).padStart(2, "0")}`;
export const stopHash = (index: number) => `#${stopAnchorId(index)}`;

/** "#stop-05" -> 5; null for anything else or an index outside 0..count-1. */
export function stopIndexFromHash(hash: string, count: number): number | null {
  const match = /^#stop-(\d{2})$/.exec(hash);
  if (!match) return null;
  const index = Number(match[1]);
  return index < count ? index : null;
}

export type NavAction = "next" | "prev" | "first" | "last";

/**
 * Keys that move between stops. Space is left alone (native page scroll; Ignition uses it to
 * rev), and so is anything with a modifier, so browser and screen-reader shortcuts keep working.
 */
export function navActionForKey(event: {
  key: string;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
}): NavAction | null {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null;
  switch (event.key) {
    case "ArrowDown":
    case "ArrowRight":
    case "PageDown":
      return "next";
    case "ArrowUp":
    case "ArrowLeft":
    case "PageUp":
      return "prev";
    case "Home":
      return "first";
    case "End":
      return "last";
    default:
      return null;
  }
}

/**
 * The stop an action leads to from scroll progress p. Anywhere in a stop's park zone counts as
 * being at that stop (the zone is where the car is parked there); from between two stops,
 * "next" is the one ahead and "prev" the one behind. At the ends it stays put.
 */
export function targetStop(action: NavAction, p: number, map: DriveMap, count: number): number {
  if (action === "first") return 0;
  if (action === "last") return count - 1;
  const step = action === "next" ? 1 : -1;
  for (let i = 0; i < count; i++) {
    const [a, b] = map.parkZone(i);
    if (p >= a && p <= b) return Math.min(count - 1, Math.max(0, i + step));
  }
  // Between stops: the first zone ahead, or the last one behind.
  if (action === "next") {
    for (let i = 0; i < count; i++) if (map.parkZone(i)[0] > p) return i;
    return count - 1;
  }
  for (let i = count - 1; i >= 0; i--) if (map.parkZone(i)[1] < p) return i;
  return 0;
}

/** Keyboard focus is in something that needs arrow keys itself (fields, sliders, menus...). */
export function isTypingTarget(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if ((el as HTMLElement).isContentEditable) return true;
  const role = el.getAttribute("role");
  return (
    role === "slider" ||
    role === "spinbutton" ||
    role === "listbox" ||
    role === "menu" ||
    role === "tablist" ||
    role === "radiogroup" ||
    role === "combobox"
  );
}
