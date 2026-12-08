import { site, stops } from "#content";
import { describe, expect, it } from "vitest";
import { createDriveMap } from "@/src/lib/driveMap";
import {
  ANNOUNCE_DELAY_MS,
  createAnnouncer,
  fillTemplate,
  overlayBoxes,
  overlayLook,
  OVERLAY_RISE_PX,
  placeFromKicker,
} from "@/src/lib/overlay";

const map = createDriveMap(stops);
const TOTAL_VH = stops.length * 100;
const LIMIT = TOTAL_VH - 100;
const boxes = overlayBoxes(map, stops.length, TOTAL_VH);

/** Scroll range (vh) during which the box's 100vh sticky child is pinned to the viewport. */
const pinned = (i: number) => [boxes[i]!.top, boxes[i]!.top + boxes[i]!.height - 100] as const;

describe("overlayBoxes", () => {
  it("pins each panel for its whole park zone plus the fades either side", () => {
    stops.forEach((_, i) => {
      const [a, b] = map.parkZone(i);
      const [from, to] = pinned(i);
      expect(from).toBeCloseTo(Math.max(0, (a - map.fade) * LIMIT), 9);
      expect(to).toBeCloseTo(Math.min(LIMIT, (b + map.fade) * LIMIT), 9);
      expect(from).toBeLessThanOrEqual(a * LIMIT);
      expect(to).toBeGreaterThanOrEqual(b * LIMIT);
    });
  });

  it("keeps every box inside the page", () => {
    for (const box of boxes) {
      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.top + box.height).toBeLessThanOrEqual(TOTAL_VH + 1e-9);
      expect(box.height).toBeGreaterThanOrEqual(100);
    }
    expect(boxes[0]!.top).toBe(0);
    expect(boxes.at(-1)!.top + boxes.at(-1)!.height).toBeCloseTo(TOTAL_VH, 9);
  });

  it("never pins two panels at once (neighbouring fades do not overlap)", () => {
    for (let i = 1; i < boxes.length; i++) {
      expect(pinned(i)[0]).toBeGreaterThanOrEqual(pinned(i - 1)[1] - 1e-9);
    }
  });

  it("puts the panels in road order (document order = reading order)", () => {
    for (let i = 1; i < boxes.length; i++) {
      expect(boxes[i]!.top).toBeGreaterThan(boxes[i - 1]!.top);
    }
  });

  it("rejects a page that cannot scroll", () => {
    expect(() => overlayBoxes(map, stops.length, 100)).toThrow(/must be > 100/);
  });
});

describe("overlayLook", () => {
  it("is hidden at weight 0 and fully shown at weight 1", () => {
    expect(overlayLook(0)).toEqual({ opacity: 0, shift: OVERLAY_RISE_PX, interactive: false });
    expect(overlayLook(1)).toEqual({ opacity: 1, shift: 0, interactive: true });
  });

  it("eases through the middle and becomes clickable from half weight", () => {
    const half = overlayLook(0.5);
    expect(half.opacity).toBeCloseTo(0.5, 12);
    expect(half.shift).toBeCloseTo(OVERLAY_RISE_PX / 2, 12);
    expect(half.interactive).toBe(true);
    expect(overlayLook(0.25).opacity).toBeLessThan(0.25);
    expect(overlayLook(0.49).interactive).toBe(false);
  });

  it("fades without sliding under reduced motion", () => {
    expect(overlayLook(0, true).shift).toBe(0);
    expect(overlayLook(0.3, true).shift).toBe(0);
  });

  it("clamps weights outside 0..1", () => {
    expect(overlayLook(-1)).toEqual(overlayLook(0));
    expect(overlayLook(2)).toEqual(overlayLook(1));
  });
});

describe("createAnnouncer", () => {
  it("announces a stop once the car has stayed parked for the delay", () => {
    const a = createAnnouncer(null);
    expect(a.update("town", 0)).toBeNull();
    expect(a.update("town", ANNOUNCE_DELAY_MS - 1)).toBeNull();
    expect(a.update("town", ANNOUNCE_DELAY_MS)).toBe("town");
    expect(a.update("town", ANNOUNCE_DELAY_MS + 500)).toBeNull(); // no repeat
  });

  it("stays quiet while scrolling past a stop without parking", () => {
    const a = createAnnouncer(null);
    expect(a.update("town", 0)).toBeNull();
    expect(a.update(null, 200)).toBeNull();
    expect(a.update("checkpoint", 400)).toBeNull();
    expect(a.update(null, 500)).toBeNull();
    expect(a.update(null, 5000)).toBeNull();
  });

  it("does not announce the stop the page opens on, but does after leaving and coming back", () => {
    const a = createAnnouncer("ignition");
    expect(a.update("ignition", 10_000)).toBeNull();
    expect(a.update("learner", 10_000)).toBeNull();
    expect(a.update("learner", 10_000 + ANNOUNCE_DELAY_MS)).toBe("learner");
    expect(a.update("ignition", 20_000)).toBeNull();
    expect(a.update("ignition", 20_000 + ANNOUNCE_DELAY_MS)).toBe("ignition");
  });

  it("reports when a parked stop is still waiting to be announced", () => {
    const a = createAnnouncer("ignition", 100);
    a.update("ignition", 0);
    expect(a.waiting()).toBe(false); // already announced: nothing to wait for
    a.update("town", 10);
    expect(a.waiting()).toBe(true);
    a.update("town", 110);
    expect(a.waiting()).toBe(false);
    a.update(null, 120);
    expect(a.waiting()).toBe(false);
  });

  it("restarts the wait when the parked stop changes", () => {
    const a = createAnnouncer(null, 100);
    a.update("town", 0);
    a.update("checkpoint", 90);
    expect(a.update("checkpoint", 150)).toBeNull();
    expect(a.update("checkpoint", 190)).toBe("checkpoint");
  });
});

describe("announcement copy", () => {
  it("fills named placeholders and rejects unknown ones", () => {
    expect(fillTemplate("Stop {n} of {total}", { n: 4, total: 9 })).toBe("Stop 4 of 9");
    expect(() => fillTemplate("Stop {n} of {totl}", { n: 4, total: 9 })).toThrow(/\{totl\}/);
  });

  it("takes the place name from the kicker", () => {
    expect(placeFromKicker("Stop 03 · Checkpoint")).toBe("Checkpoint");
    expect(() => placeFromKicker("Checkpoint")).toThrow(/must look like/);
  });

  it("reads every real stop as 'Stop N of 9: Place, Title'", () => {
    const lines = stops.map((s, i) =>
      fillTemplate(site.drive.announceStop, {
        position: i + 1,
        total: stops.length,
        place: placeFromKicker(s.kicker),
        title: s.title,
      }),
    );
    expect(lines[3]).toBe("Stop 4 of 9: Checkpoint, Sentinel");
    expect(lines[0]).toMatch(/^Stop 1 of 9: Ignition, /);
    expect(lines[8]).toMatch(/^Stop 9 of 9: Summit camp, /);
  });
});
