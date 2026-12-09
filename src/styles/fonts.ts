// Fonts via next/font (self-hosted at build time, no layout shift; docs/CONCEPT.md §6 "Type").
// - Display: Bricolage Grotesque (variable, with the optical-size axis).
// - Body: Figtree, standing in for Satoshi / General Sans. Those are Fontshare fonts under the ITF
//   Free Font License, which forbids making the files available from a public repository, and
//   this repo is public. To switch, load Satoshi with next/font/local from a private source and
//   point --font-body at it in tokens.css.
// - Signs / HUD numbers: Overpass, with tabular figures where numbers change (class tabular-nums).
// Only latin subsets; Devanagari for the bols comes with the tabla (T5.3).
import { Bricolage_Grotesque, Figtree, Overpass } from "next/font/google";

export const displayFont = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-bricolage",
  display: "swap",
});

export const bodyFont = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
  display: "swap",
});

export const hudFont = Overpass({
  subsets: ["latin"],
  variable: "--font-overpass",
  display: "swap",
  preload: false, // only the HUD and signs use it, below the fold
});

/** Class names that define the three font variables; set on <html>. */
export const fontVariables = [displayFont.variable, bodyFont.variable, hudFont.variable].join(" ");
