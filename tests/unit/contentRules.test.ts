import { describe, expect, it } from "vitest";
import { checkContent, findPlaceholders, STOP_IDS, type ContentSet } from "@/src/lib/contentRules";

const validSet = (): ContentSet => ({
  route: { points: Array.from({ length: 10 }, (_, i) => ({ id: `p${i}` })) },
  stops: STOP_IDS.map((id, index) => ({ id, index, anchor: index === 8 ? "p9" : `p${index}` })),
  stones: Array.from({ length: 7 }, (_, i) => ({ id: `stone-${i}` })),
  signs: [{ id: "sign-a" }],
  photos: [{ id: "photo-a", stopId: "summit" }],
  projects: [{ slug: "sentinel" }],
});

describe("checkContent", () => {
  it("rejects a /highway project with no project file", () => {
    const c = {
      ...validSet(),
      highway: { work: { projects: [{ slug: "sentinel" }, { slug: "nope" }] } },
    };
    expect(checkContent(c)).toEqual([
      'highway.yaml › work: project "nope" has no matching content/projects/nope.mdx',
    ]);
  });

  it("accepts valid content", () => {
    expect(checkContent(validSet())).toEqual([]);
  });

  it("requires exactly nine stops and names the missing one", () => {
    const c = validSet();
    c.stops = c.stops.filter((s) => s.id !== "dhaba").map((s, index) => ({ ...s, index }));
    const problems = checkContent(c);
    expect(problems).toContain("stops.yaml: expected 9 stops, found 8");
    expect(problems).toContain('stops.yaml: missing stop "dhaba"');
  });

  it("requires kickers to read 'Stop NN · Place' with the stop's own number", () => {
    const c = validSet();
    c.stops[3] = { ...c.stops[3]!, kicker: "Stop 03 · Checkpoint" };
    c.stops[4] = { ...c.stops[4]!, kicker: "Stop 05 · Crossroads" };
    c.stops[5] = { ...c.stops[5]!, kicker: "The dhaba" };
    expect(checkContent(c)).toEqual([
      'stops.yaml › crossroads: kicker "Stop 05 · Crossroads" must look like "Stop 04 · Place name"',
      'stops.yaml › dhaba: kicker "The dhaba" must look like "Stop 05 · Place name"',
    ]);
  });

  it("rejects stop indexes out of sequence", () => {
    const c = validSet();
    c.stops[3] = { ...c.stops[3]!, index: 4 };
    expect(checkContent(c).some((p) => p.includes("out of sequence"))).toBe(true);
  });

  it("requires anchors to follow the road", () => {
    const c = validSet();
    c.stops[5] = { ...c.stops[5]!, anchor: "p1" };
    expect(checkContent(c)).toContain(
      'stops.yaml › dhaba: anchor "p1" must come after crossroads\'s anchor "p4" in route.yaml (stops follow the road)',
    );
  });

  it("rejects an anchor that is not a route point", () => {
    const c = validSet();
    c.stops[2] = { ...c.stops[2]!, anchor: "nowhere" };
    expect(checkContent(c)).toContain(
      'stops.yaml › town: anchor "nowhere" is not a point id in route.yaml',
    );
  });

  it("pins ignition to the first route point and summit to the last", () => {
    const c = validSet();
    // New points before and after the road: ignition (p0) and summit (p9) are no longer the ends.
    c.route.points.unshift({ id: "p-1" });
    c.route.points.push({ id: "p10" });
    const problems = checkContent(c);
    expect(problems).toHaveLength(2);
    expect(problems).toContain('stops.yaml › summit: anchor must be the last route point "p10"');
    expect(problems).toContain('stops.yaml › ignition: anchor must be the first route point "p-1"');
  });

  it("rejects duplicate route point ids", () => {
    const c = validSet();
    c.route.points[3] = { id: "p2" };
    expect(checkContent(c)).toContain('route.yaml: duplicate id "p2"');
  });

  it("rejects duplicate ids", () => {
    const c = validSet();
    c.signs.push({ id: "sign-a" });
    expect(checkContent(c)).toContain('signs.yaml: duplicate id "sign-a"');
  });

  it.each([6, 13])("rejects %i milestone stones", (n) => {
    const c = validSet();
    c.stones = Array.from({ length: n }, (_, i) => ({ id: `s${i}` }));
    expect(checkContent(c)).toContain(`stones.yaml: expected 7-12 milestone stones, found ${n}`);
  });

  it("rejects a projectSlug without a project file", () => {
    const c = validSet();
    c.stops[3] = { ...c.stops[3]!, projectSlug: "nope" };
    expect(checkContent(c)).toContain(
      'stops.yaml › checkpoint: projectSlug "nope" has no matching content/projects/nope.mdx',
    );
  });

  it("rejects a photo pointing at an unknown stop", () => {
    const c = validSet();
    c.photos = [{ id: "p1", stopId: "beach" }];
    expect(checkContent(c)).toContain('photos.yaml › p1: stopId "beach" is not a known stop');
  });
});

describe("findPlaceholders", () => {
  it("lists every field holding TODO(content), labelled by id", () => {
    const found = findPlaceholders({
      stones: [
        { id: "tabla", story: "Teental has 16 beats" },
        { id: "peaks", distance: "TODO(content)", story: "TODO(content)" },
      ],
      site: { name: "Switchbacks" },
    });
    expect(found).toEqual(["stones › peaks › distance", "stones › peaks › story"]);
  });

  it("returns nothing when content is complete", () => {
    expect(findPlaceholders({ site: { name: "Switchbacks" } })).toEqual([]);
  });
});
