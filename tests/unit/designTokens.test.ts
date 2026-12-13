import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AA_LARGE_OR_UI, AA_TEXT, contrastRatio, parseHex } from "@/src/lib/contrast";
import {
  fluidSize,
  SCENE_PALETTES,
  TIMES_OF_DAY,
  TYPE_SCALE,
  UI_COLORS,
} from "@/src/lib/designTokens";

const css = readFileSync("src/styles/tokens.css", "utf8");
/** Value of a CSS custom property declared in tokens.css. */
const cssVar = (name: string) => {
  const match = new RegExp(`--${name}:\\s*([^;]+);`).exec(css);
  if (!match) throw new Error(`--${name} is missing from tokens.css`);
  return match[1]!.trim();
};

describe("tokens.css matches src/lib/designTokens.ts", () => {
  it("has every UI colour", () => {
    for (const [name, value] of Object.entries(UI_COLORS)) {
      expect(cssVar(`color-${name}`).toLowerCase()).toBe(value.toLowerCase());
    }
  });

  it("has every scene palette colour", () => {
    for (const time of TIMES_OF_DAY) {
      const p = SCENE_PALETTES[time];
      expect(cssVar(`${time}-sky-top`)).toBe(p.skyTop.toLowerCase());
      expect(cssVar(`${time}-sky-horizon`)).toBe(p.skyHorizon.toLowerCase());
      expect(cssVar(`${time}-land-1`)).toBe(p.land[0].toLowerCase());
      expect(cssVar(`${time}-land-2`)).toBe(p.land[1].toLowerCase());
      expect(cssVar(`${time}-accent`)).toBe(p.accent.toLowerCase());
    }
  });

  it("has every type step with its fluid size and line height", () => {
    for (const step of TYPE_SCALE) {
      expect(cssVar(`text-${step.name}`)).toBe(fluidSize(step.min, step.max));
      expect(Number(cssVar(`text-${step.name}--line-height`))).toBe(step.lineHeight);
    }
  });
});

describe("fluidSize", () => {
  it("hits the minimum at 360 px and the maximum at 1280 px", () => {
    const size = fluidSize(1, 2);
    const [, interceptRem, slopeVw] = /clamp\(1rem, ([\d.-]+)rem \+ ([\d.-]+)vw, 2rem\)/
      .exec(size)!
      .map(Number) as [number, number, number];
    const at = (px: number) => interceptRem * 16 + (slopeVw / 100) * px;
    expect(at(360) / 16).toBeCloseTo(1, 3);
    expect(at(1280) / 16).toBeCloseTo(2, 3);
  });

  it("grows with the step: each size is at least the next one down", () => {
    for (let i = 1; i < TYPE_SCALE.length; i++) {
      expect(TYPE_SCALE[i - 1]!.min).toBeGreaterThanOrEqual(TYPE_SCALE[i]!.min);
      expect(TYPE_SCALE[i - 1]!.max).toBeGreaterThanOrEqual(TYPE_SCALE[i]!.max);
    }
  });
});

describe("contrast (NFR-A4)", () => {
  it("matches known WCAG values", () => {
    expect(contrastRatio("#000", "#fff")).toBeCloseTo(21, 6);
    expect(contrastRatio("#fff", "#fff")).toBeCloseTo(1, 6);
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
    expect(parseHex("#1e5b3a")).toEqual([30, 91, 58]);
    expect(() => parseHex("blue")).toThrow(/not a hex colour/);
  });

  it("every UI text pairing passes AA", () => {
    const c = UI_COLORS;
    expect(contrastRatio(c.ink, c.paper)).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrastRatio(c["ink-soft"], c.paper)).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrastRatio(c.paper, c.asphalt)).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrastRatio(c["sign-text"], c.sign)).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrastRatio(c.error, c.paper)).toBeGreaterThanOrEqual(AA_TEXT);
    expect(contrastRatio(c.ink, c.milestone)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it("the focus ring shows on every background (its ink edge or its yellow)", () => {
    const backgrounds = [
      UI_COLORS.paper,
      UI_COLORS.asphalt,
      UI_COLORS.sign,
      ...TIMES_OF_DAY.flatMap((t) => [SCENE_PALETTES[t].skyTop, SCENE_PALETTES[t].skyHorizon]),
    ];
    for (const bg of backgrounds) {
      const best = Math.max(
        contrastRatio(UI_COLORS.milestone, bg),
        contrastRatio(UI_COLORS.ink, bg),
      );
      expect(best, bg).toBeGreaterThanOrEqual(AA_LARGE_OR_UI);
    }
  });
});
