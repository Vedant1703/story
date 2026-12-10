# Overnight report: 8–10 December 2026

You asked me to keep working while you slept, make the decisions myself and fix the bugs I found.
I finished **8 tasks** (T1.5, T1.6, T1.7, T0.3, T0.8, T2.1, T2.4, T2.9). All are on `main`.

Before each push, a task had to pass all of these:

- `pnpm check`
- `format:check`
- the production build
- the JS budget
- the full E2E suite against the production build, at desktop width and at 390 px

GitHub CI was green for every push. The last one, T2.9, was still queued when I wrote this.

Totals: 172 unit tests and 70 E2E tests.

## Start here (5 minutes)

```
pnpm dev
open "http://localhost:3000/drive?tier=high"         # the drive: 3D world, panels, sky
open "http://localhost:3000/drive?tier=high&debug"   # + tuning panel
open "http://localhost:3000/drive#stop-05"           # deep link to the dhaba
open "http://localhost:3000/tokens"                  # every colour and type size
```

Scroll, or use the arrow keys or Page Up/Down, to drive. Home and End jump to the first and last
stops.

## Done

| Task | What you can now do | Commit |
| --- | --- | --- |
| T1.5 Stop overlays | Each stop has a panel that fades in by stop weight. Screen readers hear "Stop 4 of 9: Checkpoint, Sentinel". | `9c2c668` |
| T1.6 Keyboard and deep links | The keys above drive stop to stop. `#stop-05` opens the dhaba. Back and reload return you to the same place. | `f406ec7` |
| T1.7 Debug panel | `?debug` shows live values and the "Feel" knobs. "copy values" puts the knob settings on the clipboard. | `8f60b8e` |
| T0.3 Design tokens | Colours, the 4 time-of-day palettes and a fluid type scale live in `tokens.css` and `designTokens.ts`. Real fonts. `/tokens` shows them all. | `7ab9b6b` |
| T0.8 CI budgets | CI fails on any broken budget (see below). | `54602b7` |
| T2.1 3D canvas and tiers | A placeholder 3D world sits behind the panels. Details below. | `6104f80` |
| T2.4 Time of day | Sky, fog, sun and fill light blend dawn → noon → golden hour → night along the road. Details below. | `26e7c7d` |
| T2.9 Car motion | The car sits on the road. Wheels turn by distance; the body leans out of bends (max 4°) and pitches with acceleration. Exhaust puffs. | `396e8ac` |

**T0.8, what fails CI:**
- first-load JS over 150 kB, or any single chunk over 500 kB
- Lighthouse Accessibility or Best Practices below 100
- CLS above 0.01
- SEO below 100 on `/`
- any serious or critical axe issue on any page

**T2.1, the 3D world:**
- **What's drawn:** ground, the real road from `route.yaml`, a box car and a chase camera.
- **Tiers:** detected automatically, or forced with `?tier=high|medium|low|lite`.
- **Frame drops:** sustained drops step the tier down.
- **Failures:** a lost GPU context or any 3D error falls back to Lite.

**T2.4, time of day:**
- **Sky shader:** gradient, sun disc, and stars at night.
- **Keyframes:** they follow each stop's `timeOfDay` in `stops.yaml`, so the light moves with the content.

## Things that need your eye

1. **The drive's feel.** Open `/drive?debug`, scroll, and try the knobs: follow (s), stop ease,
   smoothing, wheel ×, touch ×. When you like it, press "copy values" and paste the result to me. The
   defaults are `TUNING_DEFAULTS` in `src/store/tuning.ts`.
2. **The lighting**, in `src/drive/world/lighting.ts`.
   - Sky and ground colours come from your palettes. Sun angles, intensities and fog are my first
     guesses.
   - I raised the fill light at dawn, golden hour and night; the flat poster rendering looked gloomy
     without it.
   - Compare `#stop-01` (dawn), `#stop-04` (noon), `#stop-07` (golden) and `#stop-08` (night), each
     with `?tier=high`.
3. **The placeholder world is a grey box on purpose** (milestone M2). Known issue: on steep climbing
   hairpins the chase camera can trail behind and dip below the road. T2.11, the camera rig, fixes
   that. It's the next task.
4. **Panel styling:** paper cards with Bricolage Grotesque titles, Figtree text and Overpass kickers.
   Bottom-left on desktop, bottom-centre on phones.
5. **The announcement wording:** `drive.announceStop` in `content/site.yaml`.

## Decisions I made for you

- **Body font is Figtree, not Satoshi.**
  - Satoshi and General Sans use the ITF Free Font License, which forbids making the font files
    available from a public repository, and `Vedant1703/story` is public.
  - Figtree (OFL) is the closest free match.
  - To switch, see the comment at the top of `src/styles/fonts.ts`.
- **Keyboard:**
  - ArrowDown/Right and PageDown go to the next stop. ArrowUp/Left and PageUp go to the previous one.
    Home and End go to the first and last stops.
  - Space is left alone, for Ignition's rev in T3.0.
  - Keys with modifiers pass through to the browser and screen readers.
  - Quick presses queue up.
  - Focus moves to the new stop's panel, so Tab continues from there.
- **The URL follows the car** (`#stop-03`) via `replaceState`, so no history entries pile up.
- **Focus ring:** a `--milestone` yellow outline with a thin ink edge. Yellow alone on paper is 1.6:1,
  too faint to see.
- **Tier detection is conservative.**
  - Phones start at Low, or Medium if strong.
  - Software renderers get Lite.
  - The tier can only go down at runtime, never up.
  - Detection runs after the page has loaded and the browser is idle.
- **Lighthouse in CI:** Performance and LCP only *warn*, because shared CI machines are noisy. Local
  runs show 98–100 and LCP 0.8 s.
- **The canvas renders "flat"** (no tone mapping), so your palette colours appear exactly as designed.
- **Placeholder favicon:** `app/icon.svg`, a milestone stone. It fixes the `/favicon.ico` 404, which
  would fail Lighthouse. Final icons are still T6.5.
- **The bottom-right text readout** only shows with `?debug`.

## Bugs found and fixed along the way

- **The 3D world fell back to Lite on a healthy 64 fps machine.**
  - Cause: three problems stacked up. drei's `onFallback` downgraded on harmless fps flip-flops. Each
    downgrade re-created the canvas. R3F's own context loss during disposal then looked like a GPU
    crash.
  - Fix: only a sustained drop below 45 fps (28 on Low) steps down, and the canvas is never
    re-created.
- **A lost GPU context crashed the whole page** ("This page couldn't load") in production, on the
  phone-sized test project.
  - Added an error boundary: any 3D error now shows Lite and the page keeps working.
  - Added a context-loss listener that doesn't depend on R3F's own timing.
- **`/drive` Lighthouse performance fell to 73** when the 3D world arrived.
  - Cause: tier detection created a WebGL context during hydration, a 1.5 s long task.
  - Fix: it now runs when the browser is idle. Back to 98.
- **Keyboard "next" from the top of the page stayed at Ignition.** My unit test had the same mistake;
  both are fixed.
- **Quick repeated key presses moved only one stop.**
- **The announcer could re-arm a timer forever** while parked.
- **An E2E race in the T1.5 overlay test.** It checked a panel was visible before the fader had run,
  when every server-rendered panel is visible anyway. It now waits until exactly one panel shows.
- **Tailwind v4 dropped unused theme variables**, so the type scale didn't apply. Fixed with
  `@theme static`.

## Budgets and scores

| Page | First-load JS (gzip) | Lighthouse (mobile, local) |
| --- | --- | --- |
| `/` | 133.9 kB of 150 | 100 / 100 / 100 / 100 |
| `/drive` | 141.8 kB of 150 | 98 / 100 / 100 / (noindex) |
| `/tokens` | 133.9 kB of 150 | 100 / 100 / 100 / (noindex) |

Lighthouse scores are Performance / Accessibility / Best Practices / SEO.

Libraries that load on demand (lazily), not counted in first-load JS:
- GSAP and Lenis
- leva (only with `?debug`)
- three.js with R3F, in a 242 kB chunk, only for 3D tiers

**Watch this:** Next 16 and React 19 alone are about 133 kB, so the first-load budget is tight. Keep
new UI code that isn't 3D small.

## New dependencies

| Package | Why | Cost to visitors |
| --- | --- | --- |
| `@axe-core/playwright` | Accessibility checks in E2E | 0 (dev only) |
| `leva` 0.10.1 | The `?debug` panel | 0 (only with `?debug`) |
| `@react-three/fiber` 9.8.2 and `@react-three/drei` 10.7.9 | The 3D world | Lazy, 3D tiers only |
| `@lhci/cli` 0.16.1 | Lighthouse in CI | 0 (run via `pnpm dlx` in CI, not in package.json) |

## Notes

- The console shows one harmless warning on 3D tiers: `THREE.Clock … deprecated`. It comes from
  inside R3F 9.8.2 with three 0.187, not our code. It should go away when R3F updates.
- Your permission settings blocked me from deleting old Lighthouse reports in `.lighthouseci/`
  (git-ignored). Nothing depends on that, and you can delete the folder whenever you like.

## Suggested next tasks

1. **T2.11, the camera rig:** chase, hairpin swing, stop framings from `stops.yaml`. Fixes the camera
   dipping below the road.
2. **T2.3** road ribbon, then **T2.2** terrain. That completes milestone M2 and lets the drive move
   from `/drive` to `/`.
3. **T0.5** shared UI, then **T0.6** `/highway`. The recruiter page needs your resume PDF.
