import { describe, expect, it } from "vitest";
import { checkContent, findPlaceholders, STOP_IDS, type ContentSet } from "@/src/lib/contentRules";

const validSet = (): ContentSet => ({
  stops: STOP_IDS.map((id, index) => ({ id, index, t: index / 8 })),
  stones: Array.from({ length: 7 }, (_, i) => ({ id: `stone-${i}` })),
  signs: [{ id: "sign-a" }],
  photos: [{ id: "photo-a", stopId: "summit" }],
  projects: [{ slug: "sentinel" }],
});

describe("checkContent", () => {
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

  it("rejects stop indexes out of sequence", () => {
    const c = validSet();
    c.stops[3] = { ...c.stops[3]!, index: 4 };
    expect(checkContent(c).some((p) => p.includes("out of sequence"))).toBe(true);
  });

  it("requires t to increase along the road", () => {
    const c = validSet();
    c.stops[5] = { ...c.stops[5]!, t: 0.1 };
    expect(checkContent(c)).toContain(
      "stops.yaml › dhaba: t 0.1 must be greater than crossroads's t 0.5 (stops follow the road)",
    );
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
