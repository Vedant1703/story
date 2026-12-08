// @vitest-environment happy-dom
import { stops } from "#content";
import { describe, expect, it } from "vitest";
import { createDriveMap } from "@/src/lib/driveMap";
import {
  isTypingTarget,
  navActionForKey,
  stopAnchorId,
  stopHash,
  stopIndexFromHash,
  targetStop,
} from "@/src/lib/stopNav";

const map = createDriveMap(stops);
const n = stops.length;

describe("hash deep links", () => {
  it("round-trips every stop", () => {
    stops.forEach((_, i) => expect(stopIndexFromHash(stopHash(i), n)).toBe(i));
    expect(stopAnchorId(5)).toBe("stop-05");
    expect(stopHash(5)).toBe("#stop-05");
  });

  it("rejects other hashes and stops that do not exist", () => {
    for (const h of ["", "#", "#stop-5", "#stop-005", "#stop-09", "#top", "stop-03"]) {
      expect(stopIndexFromHash(h, n)).toBeNull();
    }
  });
});

describe("navActionForKey", () => {
  it("maps arrows, page keys, Home and End", () => {
    expect(navActionForKey({ key: "ArrowDown" })).toBe("next");
    expect(navActionForKey({ key: "ArrowRight" })).toBe("next");
    expect(navActionForKey({ key: "PageDown" })).toBe("next");
    expect(navActionForKey({ key: "ArrowUp" })).toBe("prev");
    expect(navActionForKey({ key: "ArrowLeft" })).toBe("prev");
    expect(navActionForKey({ key: "PageUp" })).toBe("prev");
    expect(navActionForKey({ key: "Home" })).toBe("first");
    expect(navActionForKey({ key: "End" })).toBe("last");
  });

  it("leaves Space, letters and modified keys alone", () => {
    expect(navActionForKey({ key: " " })).toBeNull();
    expect(navActionForKey({ key: "a" })).toBeNull();
    expect(navActionForKey({ key: "ArrowDown", altKey: true })).toBeNull();
    expect(navActionForKey({ key: "ArrowDown", metaKey: true })).toBeNull();
    expect(navActionForKey({ key: "PageDown", shiftKey: true })).toBeNull();
    expect(navActionForKey({ key: "Home", ctrlKey: true })).toBeNull();
  });
});

describe("targetStop", () => {
  it("steps one stop at a time from a parked stop", () => {
    for (let i = 0; i < n; i++) {
      const p = map.pForStop(i);
      expect(targetStop("next", p, map, n)).toBe(Math.min(i + 1, n - 1));
      expect(targetStop("prev", p, map, n)).toBe(Math.max(i - 1, 0));
    }
  });

  it("from between stops goes to the one ahead or behind", () => {
    const [, leave] = map.parkZone(3);
    const [arrive] = map.parkZone(4);
    const mid = (leave + arrive) / 2;
    expect(targetStop("next", mid, map, n)).toBe(4);
    expect(targetStop("prev", mid, map, n)).toBe(3);
  });

  it("anywhere in a park zone counts as being at that stop", () => {
    const [a, b] = map.parkZone(2);
    for (const p of [a, (a + b) / 2, b]) {
      expect(targetStop("next", p, map, n)).toBe(3);
      expect(targetStop("prev", p, map, n)).toBe(1);
    }
    // The very top of the page is ignition's zone: next is the learner's road, not ignition.
    expect(targetStop("next", 0, map, n)).toBe(1);
    expect(targetStop("prev", 1, map, n)).toBe(n - 2);
  });

  it("goes to the first and last stops", () => {
    expect(targetStop("first", 0.5, map, n)).toBe(0);
    expect(targetStop("last", 0.5, map, n)).toBe(n - 1);
  });
});

describe("isTypingTarget", () => {
  const el = (tag: string, attrs: Record<string, string> = {}) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  };

  it("protects fields and widgets that use arrow keys", () => {
    expect(isTypingTarget(el("input"))).toBe(true);
    expect(isTypingTarget(el("textarea"))).toBe(true);
    expect(isTypingTarget(el("select"))).toBe(true);
    expect(isTypingTarget(el("div", { role: "slider" }))).toBe(true);
  });

  it("does not treat links, buttons or the page as typing targets", () => {
    expect(isTypingTarget(el("a"))).toBe(false);
    expect(isTypingTarget(el("button"))).toBe(false);
    expect(isTypingTarget(document.body)).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});
