# Overnight report: 8–9 December 2026

You asked me to keep working while you slept, make the decisions myself and fix any bugs I found. This
is what happened, task by task. Everything listed here is on `main`. Each task passed `pnpm check`,
`format:check`, the build and the full E2E suite (desktop + 390 px) against the production build before
I pushed it.

## How to look at it

```
pnpm dev
open http://localhost:3000/drive          # the drive preview
open http://localhost:3000/drive?debug    # with the tuning panel
open http://localhost:3000/drive#stop-05  # deep link to the dhaba
```

## Done

| Task | What you can now do | Commit |
| --- | --- | --- |
| T1.5 Stop overlays | A panel per stop that fades in by stop weight; screen readers hear "Stop 4 of 9: Checkpoint, Sentinel" | `9c2c668` |
| T1.6 Keyboard and deep links | Arrows / Page Up-Down / Home / End drive stop to stop; `#stop-05` opens the dhaba; Back and reload restore the position | `f406ec7` |
| T1.7 Debug panel | `?debug` shows live values and the "Feel" knobs; "copy values" puts them on the clipboard | `8f60b8e` |
| T0.3 Design tokens | Colours, the 4 time-of-day palettes and a fluid type scale in `tokens.css` + `designTokens.ts`; real fonts; `/tokens` shows them all | `7ab9b6b` |
| T0.8 CI budgets | CI now fails on: first-load JS > 150 kB, a chunk > 500 kB, Lighthouse a11y/best-practices < 100, CLS > 0.01, SEO < 100 on `/`, any serious axe issue | `54602b7` |

## Things that need your eye

1. **The drive's feel.** Open `/drive?debug`, scroll, and play with the knobs: follow (s), stop ease,
   smoothing, wheel ×, touch ×. When you like it, press "copy values" and paste the result to me. The
   shipped defaults live in `src/store/tuning.ts` (`TUNING_DEFAULTS`).
2. **Panel look.** The stop panels are plain paper cards with system fonts until the design tokens and
   fonts land (T0.3).
3. **The announcement wording** in `content/site.yaml` (`drive.announceStop`).

## Decisions I made for you

- **Body font is Figtree, not Satoshi.** Satoshi/General Sans are under the ITF Free Font License,
  which forbids making the font files available from a public repository, and `Vedant1703/story` is
  public. Figtree (OFL, Google Fonts) is the closest free match. Display is Bricolage Grotesque and HUD is
  Overpass, as planned. To switch, see the comment at the top of `src/styles/fonts.ts`.
- **Focus ring:** a `--milestone` yellow outline with a thin ink edge. Yellow alone on paper is only
  1.6:1, which is too faint to see.
- **Lighthouse in CI:** Performance and LCP only *warn* (shared CI machines are noisy; the first CI run
  already warned on LCP while local runs show 0.8 s). Accessibility, Best Practices, CLS and SEO on `/`
  fail the build.
- **Placeholder favicon** (`app/icon.svg`, a milestone stone) to stop the `/favicon.ico` 404. Final
  icons are still T6.5.

- **Keyboard keys:** ArrowDown/Right and PageDown mean next stop; ArrowUp/Left and PageUp mean
  previous; Home and End go to the first and last stops. Space is left alone (native page scroll), so
  Ignition can use it for the rev in T3.0. Keys with modifiers pass through to the browser and screen
  readers.
- **Focus follows the car.** After a key jump, keyboard focus moves to that stop's panel, so Tab
  continues from where you are.
- **The URL follows the car** (`#stop-03`) via `replaceState`, so no history entries pile up. At
  Ignition the hash is cleared.
- **The text readout** at the bottom right is now hidden unless `?debug` is on.

## Bugs found and fixed along the way

- **Keyboard "next" from the top of the page stayed at Ignition.** The car is parked at Ignition but
  before the middle of its park zone, so "the first stop ahead" was Ignition itself. Now anywhere in a
  park zone counts as being at that stop. My unit test had encoded the same mistake; it is fixed too.
- **Quick repeated presses moved only one stop.** Presses during a glide now count from where the car
  is heading.
- **The announcer could re-arm a timer forever** while parked at an already-announced stop. Fixed, with
  a test.
- **My bundle-size script counted the `noModule` polyfills** (case-sensitive match). I re-ran the
  original method; the published numbers are the correct ones.

## Budgets

Lighthouse (mobile, local production build): Performance 100, Accessibility 100, Best Practices 100
on every page, SEO 100 on `/`, LCP 0.8 s, CLS 0.

| | First-load JS (gzip) | Budget |
| --- | --- | --- |
| `/` | 133.9 kB | 150 kB |
| `/drive` | 139.9 kB | 150 kB |

Next 16 + React 19 alone is about 133 kB, so there is roughly 10 kB of room before the 3D world. GSAP,
Lenis and leva all load lazily.
