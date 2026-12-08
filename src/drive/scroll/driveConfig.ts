// Drive layout shared by server and client code. Kept out of the "use client" modules: a server
// component importing a value from one gets a client reference, not the value.
import { stops } from "#content";
import { createDriveMap } from "@/src/lib/driveMap";

/** Scroll length per stop, in viewport heights (9 stops -> 9 screens). Tune in T1.7. */
export const SCROLL_VH_PER_STOP = 100;
/** How quickly the car catches up with the scroll, in seconds. Tune in T1.7. */
export const FOLLOW_SMOOTH_TIME = 0.35;

/** Scroll progress -> road position, park zones and stop weights for the real content. */
export const driveMap = createDriveMap(stops);
