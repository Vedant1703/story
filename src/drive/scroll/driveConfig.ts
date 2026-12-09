// Drive layout shared by server and client code. Kept out of the "use client" modules: a server
// component importing a value from one gets a client reference, not the value.
import { stops } from "#content";
import { createDriveMap } from "@/src/lib/driveMap";

/** Scroll length per stop, in viewport heights (9 stops -> 9 screens). Tune in T1.7. */
export const SCROLL_VH_PER_STOP = 100;
// Drive feel (follow smoothing, ease, Lenis speeds) is tunable live: see src/store/tuning.ts.

/** Scroll progress -> road position, park zones and stop weights for the real content. */
export const driveMap = createDriveMap(stops);
