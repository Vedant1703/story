import { beforeEach, describe, expect, it, vi } from "vitest";
import { useDriveStore } from "@/src/store/drive";

const drive = () => useDriveStore.getState();

beforeEach(() => drive().reset());

describe("drive store", () => {
  it("starts parked at ignition with nothing visited", () => {
    expect(drive()).toMatchObject({ p: 0, t: 0, velocity: 0, activeStop: null, stopWeight: 0 });
    expect(drive().visited.size).toBe(0);
  });

  it("setMotion writes p, t and velocity in one update, clamping p and t to 0..1", () => {
    const listener = vi.fn();
    const unsubscribe = useDriveStore.subscribe(listener);
    drive().setMotion(1.2, -0.1, 0.4);
    unsubscribe();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(drive()).toMatchObject({ p: 1, t: 0, velocity: 0.4 });
  });

  it("setMotion ignores non-finite values", () => {
    drive().setMotion(0.5, 0.4, 0.1);
    drive().setMotion(Number.NaN, 0.5, 0);
    drive().setMotion(0.5, Number.POSITIVE_INFINITY, 0);
    expect(drive()).toMatchObject({ p: 0.5, t: 0.4, velocity: 0.1 });
  });

  it("setStop clamps the weight and zeroes it when no stop is active", () => {
    drive().setStop("dhaba", 1.5);
    expect(drive()).toMatchObject({ activeStop: "dhaba", stopWeight: 1 });
    drive().setStop(null, 0.7);
    expect(drive()).toMatchObject({ activeStop: null, stopWeight: 0 });
  });

  it("setStop does not notify when nothing changed", () => {
    drive().setStop("town", 0.5);
    const listener = vi.fn();
    const unsubscribe = useDriveStore.subscribe(listener);
    drive().setStop("town", 0.5);
    unsubscribe();
    expect(listener).not.toHaveBeenCalled();
  });

  it("markVisited replaces the Set only when a new stop is added", () => {
    drive().markVisited("learner");
    const first = drive().visited;
    drive().markVisited("learner");
    expect(drive().visited).toBe(first); // same Set: `visited` subscribers stay quiet
    drive().markVisited("town");
    expect(drive().visited).not.toBe(first);
    expect([...drive().visited]).toEqual(["learner", "town"]);
    expect(first.size).toBe(1); // the old Set was not mutated
  });

  it("subscribeWithSelector: an activeStop subscriber ignores motion updates", () => {
    const onStop = vi.fn();
    const unsubscribe = useDriveStore.subscribe((s) => s.activeStop, onStop);
    for (let i = 0; i < 100; i++) drive().setMotion(i / 100, i / 100, 0.2);
    expect(onStop).not.toHaveBeenCalled();
    drive().setStop("checkpoint", 1);
    expect(onStop).toHaveBeenCalledExactlyOnceWith("checkpoint", null);
    unsubscribe();
  });

  it("reset returns to the initial state with a fresh visited Set", () => {
    drive().setMotion(0.6, 0.55, 0.3);
    drive().setStop("toll", 0.8);
    drive().markVisited("toll");
    drive().reset();
    expect(drive()).toMatchObject({ p: 0, t: 0, velocity: 0, activeStop: null, stopWeight: 0 });
    expect(drive().visited.size).toBe(0);
  });
});
