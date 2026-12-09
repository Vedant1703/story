// Colour maths for the 3D world: sRGB hex -> linear RGB (what three.js lights and shaders work
// in) and OKLab (a perceptual space, so blending dawn into noon stays clean instead of going muddy
// through grey). Pure and allocation-free in the hot paths.
import { parseHex } from "./contrast";

export type Rgb = [number, number, number];

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** "#F6B9A4" -> linear-light RGB, each 0..1. */
export function hexToLinear(hex: string): Rgb {
  const [r, g, b] = parseHex(hex);
  return [toLinear(r / 255), toLinear(g / 255), toLinear(b / 255)];
}

/** Linear RGB -> OKLab [L, a, b] (Björn Ottosson's matrices). */
export function linearToOklab([r, g, b]: Rgb): Rgb {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** OKLab -> linear RGB, written into `out` (no allocation). Clamped to 0..1. */
export function oklabToLinear(L: number, a: number, b: number, out: Rgb): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
  out[0] = clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
  out[1] = clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
  out[2] = clamp(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
  return out;
}
