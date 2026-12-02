// @vitest-environment happy-dom
// T1.3 "Done when": no re-render storms. Scrolling writes the drive store every frame;
// components that read other values through selector hooks must not re-render.
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useActiveStop, useDriveStore, useVisitedCount } from "@/src/store/drive";

let renders: Record<string, number> = {};
const count = (name: string) => (renders[name] = (renders[name] ?? 0) + 1);

function StopTitle() {
  const stop = useActiveStop();
  count("StopTitle");
  return <h2>{stop ?? "on the road"}</h2>;
}

function TripMeter() {
  const visited = useVisitedCount();
  count("TripMeter");
  return <p>{visited} / 9</p>;
}

// Control: a component that does read t re-renders on every frame, proving the counter works.
function RoadPosition() {
  const t = useDriveStore((s) => s.t);
  count("RoadPosition");
  return <p>{t.toFixed(3)}</p>;
}

const scroll = (frames: number) =>
  act(() => {
    for (let i = 1; i <= frames; i++) {
      useDriveStore.getState().setMotion(i / frames, i / frames, 0.25);
    }
  });

beforeEach(() => {
  renders = {};
  useDriveStore.getState().reset();
});
afterEach(cleanup);

describe("selector hooks prevent re-render storms", () => {
  it("1,000 scroll frames do not re-render components that read activeStop or visited", () => {
    render(
      <>
        <StopTitle />
        <TripMeter />
      </>,
    );
    expect(renders).toEqual({ StopTitle: 1, TripMeter: 1 });

    scroll(1000);
    expect(renders).toEqual({ StopTitle: 1, TripMeter: 1 });

    act(() => useDriveStore.getState().setStop("checkpoint", 1));
    expect(renders).toEqual({ StopTitle: 2, TripMeter: 1 });

    act(() => useDriveStore.getState().markVisited("checkpoint"));
    act(() => useDriveStore.getState().markVisited("checkpoint")); // already visited: no render
    expect(renders).toEqual({ StopTitle: 2, TripMeter: 2 });
  });

  it("control: a component that reads t re-renders on each separate frame", () => {
    render(<RoadPosition />);
    for (let i = 1; i <= 5; i++) act(() => useDriveStore.getState().setMotion(i / 5, i / 5, 0));
    expect(renders.RoadPosition).toBe(6); // initial + 5 frames
  });
});
