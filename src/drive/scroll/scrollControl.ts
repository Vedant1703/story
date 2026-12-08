// One way to move the drive programmatically (keyboard, deep links, focus, later the map and film
// strip). It goes through Lenis when it is running, so a programmatic move glides like a scroll
// and Lenis never fights it; before Lenis has loaded (or under reduced motion) it jumps natively.
// The scroll layer still turns the resulting scroll into the car's motion: nothing writes the
// drive store from here.
import { driveMap } from "./driveConfig";

export interface ScrollOptions {
  /** Jump instead of gliding (deep links, restoring, reduced motion). */
  immediate?: boolean;
}

type Scroller = (top: number, options: ScrollOptions) => void;

let scroller: Scroller | null = null;

/** The scroll layer registers how to scroll (Lenis); returns an unregister function. */
export function registerScroller(next: Scroller): () => void {
  scroller = next;
  return () => {
    if (scroller === next) scroller = null;
  };
}

const scrollLimit = () => document.documentElement.scrollHeight - window.innerHeight;

export function scrollToProgress(p: number, options: ScrollOptions = {}): void {
  const top = Math.max(0, Math.min(1, p)) * scrollLimit();
  if (scroller) scroller(top, options);
  else window.scrollTo({ top, behavior: "instant" });
}

export function scrollToStop(index: number, options: ScrollOptions = {}): void {
  scrollToProgress(driveMap.pForStop(index), options);
}

/** Current scroll progress 0..1 straight from the page (not the smoothed store value). */
export function currentProgress(): number {
  const limit = scrollLimit();
  return limit > 0 ? window.scrollY / limit : 0;
}
