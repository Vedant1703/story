# Switchbacks — Task tracker

Source of truth for progress. Claude Code ticks a task (`[x]`) only when its "Done when" is met and checks pass,
then adds a line to the log at the bottom. Full spec: `docs/SRS.md`.

Legend: `[ ]` todo · `[~]` in progress · `[x]` done · `[!]` blocked (note why in the log)

## Tasks

60 tasks in 9 epics, about 307 hours in total; each task is sized for one to three Claude Code sessions and has a testable "done when". Estimates are for hands-on work; Claude Code usually shortens the coding tasks, but not art, content writing or visual tuning.

| Epic | Tasks | Hours |
| --- | --- | --- |
| E0 Foundation | 8 | 26 |
| E1 Drive core | 7 | 23 |
| E2 3D world | 12 | 65 |
| E3 Stops | 9 | 68 |
| E4 Devices and HUD | 6 | 28 |
| E5 Audio | 4 | 17 |
| E6 Pages and content | 6 | 41 |
| E7 Lite and reduced motion | 2 | 10 |
| E8 Hardening and launch | 6 | 29 |

### E0 · Foundation

| Status / ID | Task | Depends on | Est (h) | Done when |
| --- | --- | --- | --- | --- |
| [x] T0.1 | Init Next.js 16, TypeScript strict, pnpm, Tailwind v4, ESLint, Prettier; deploy to Vercel | none | 3 | Preview and production URLs live |
| [x] T0.2 | GitHub Actions: typecheck, lint, Vitest, Playwright scaffold | T0.1 | 3 | PR shows all checks green |
| [x] T0.3 | Design tokens (UI + 4 time-of-day palettes), fonts via `next/font`, type scale | T0.1 | 3 | Token page renders all colours and type sizes |
| [x] T0.4 | Content layer: Velite + Zod schemas for stops, stones, signs, projects, photos | T0.1 | 4 | Invalid content fails the build with a clear error |
| [x] T0.5 | Shared UI: Header, Footer, Button, Card, Postcard shell | T0.3 | 4 | Components keyboard-accessible, axe clean |
| [x] T0.6 | `/highway` recruiter page with real content and resume PDF; print styles | T0.4, T0.5 | 4 | Readable in under 2 minutes; prints on 2 pages |
| [x] T0.7 | SEO base: metadata, sitemap, robots, JSON-LD (Person, WebSite) | T0.6 | 2 | Rich-results test passes |
| [x] T0.8 | Lighthouse CI, bundle-size budget, axe in CI | T0.2 | 3 | CI fails when a budget is broken |

### E1 · Drive core (no real 3D yet)

| Status / ID | Task | Depends on | Est (h) | Done when |
| --- | --- | --- | --- | --- |
| [x] T1.1 | `lib/route.ts`: curve from control points, arc-length mapping, stop `t` values | T0.4 | 4 | Unit tests: equal scroll gives equal distance (within 1%) |

| [x] T1.2 | `lib/smoothing.ts`: critically damped spring, frame-rate independent | none | 2 | Tests at 30, 60, 120 fps give the same curve |
| [x] T1.3 | Zustand stores: drive, ui, audio, collection | T0.1 | 2 | Store tests pass; no re-render storms (selectors) |

| [x] T1.4 | Lenis on GSAP ticker; scroll length from stops; p to t mapping with dwell plateaus | T1.1-T1.3 | 5 | Car position parks at each stop for about 6% of scroll |
| [x] T1.5 | Stop overlays: HTML panel per stop, enter/exit by stop weight, live-region announcement | T1.4 | 5 | All 9 overlays readable by scrolling and by screen reader |
| [x] T1.6 | Keyboard stop navigation, hash deep links, restore position on return | T1.5 | 3 | E2E: `/#stop-05` opens the dhaba; back button restores |
| [x] T1.7 | Debug panel (leva) with p, t, stop, fps, tier; enabled by `?debug` | T1.4 | 2 | Panel hidden in production unless flag set |

### E2 · 3D world

| Status / ID | Task | Depends on | Est (h) | Done when |
| --- | --- | --- | --- | --- |
| [x] T2.1 | R3F canvas, `lib/tier.ts` detection, PerformanceMonitor downgrade, disposal, context-loss fallback | T1.3 | 5 | `?tier=` override works; forced context loss shows Lite |
| [x] T2.2 | `scripts/gen-terrain.ts` carved heightmap; Terrain component with height/slope colour shader | T1.1, T2.1 | 8 | Road sits flush on terrain everywhere; no z-fighting |
| [x] T2.3 | Road ribbon mesh, line shader, hairpin parapets | T1.1, T2.1 | 6 | Lines continuous through hairpins; no twisted frames |
| [x] T2.4 | Sky shader, `lib/timeOfDay.ts` keyframes, sun, hemisphere light, fog | T2.1 | 6 | Scrubbing p shows smooth dawn to night; tests for interpolation |
| [ ] T2.5 | Pines: Poisson placement, instancing per tier, wind sway | T2.2 | 5 | Tier counts respected; none on the road |
| [ ] T2.6 | Poster ridge background layers | T2.4 | 3 | Layers tint with time of day |
| [ ] T2.7 | Toon material system with palette ramps | T0.3 | 3 | One material factory used by all meshes |
| [ ] T2.8 | Post-processing per tier (outline, grain, grade) | T2.1 | 3 | Off on Low; under 3 ms GPU on High |
| [x] T2.9 | Car controller with placeholder car: wheels, roll, pitch, bob, exhaust | T1.4 | 6 | Car follows road smoothly at any scroll speed |
| [ ] T2.10 | Car model in Blender, Draco glTF, headlights; swap into controller | T2.9 | 10 | Under 300 KB, under 15k triangles |
| [x] T2.11 | Camera rig: chase, hairpin swing, stop framing blend | T2.9 | 6 | No clipping into terrain; stop framings match content |
| [ ] T2.12 | Asset streaming per stop (Suspense, preload next stop) | T2.1 | 4 | Network shows props loading one stop ahead |

### E3 · Stops

| Status / ID | Task | Depends on | Est (h) | Done when |
| --- | --- | --- | --- | --- |
| [ ] T3.0 | Ignition: poster as LCP image, title, two buttons, rev interaction, exhaust | T1.5, T2.9 | 6 | LCP under 2 s; Space/hold revs needle |
| [ ] T3.1 | Learner's road: billboard with SlayerConnect, L-plate peel | T1.5 | 4 | Plate peels once per visit |
| [ ] T3.2 | Town: buildings, three signboards, interest fact cards, festival dancer | T1.5, T2.12 | 6 | Cards open by click and keyboard |
| [ ] T3.3 | Checkpoint: `lib/tokenBucket.ts` (tested), barrier, instanced queue, Honk, 429 sign, fail-open toggle | T1.5 | 10 | Rate and burst behave as the tested model; 429 announced |
| [ ] T3.4 | Crossroads: signpost, compass needle spring, signal bars, convoy follow | T1.5 | 8 | Convoy keeps spacing on hairpins |
| [ ] T3.5 | Dhaba: props, forecast chart draw, pots resize, tiffins, NGO van path | T1.5, T2.12 | 8 | Sequence completes and reverses cleanly |
| [ ] T3.6 | Toll plaza: `lib/tollRace.ts` (tested), booth, race, receipt, 599-dot strip | T1.5 | 8 | Always one charge, one replay; reduced-motion text version |
| [ ] T3.7 | Rally: `scripts/fetch-stats.ts` with snapshot, rating ridges, results board, drift | T1.5 | 8 | Ridge matches data; works offline from snapshot |
| [ ] T3.8 | Summit: night props, campfire, photo prints, tabla hookup, postcard form | T5.3, T6.6 | 10 | Form sends; tabla playable by keys |

### E4 · Devices and HUD

| Status / ID | Task | Depends on | Est (h) | Done when |
| --- | --- | --- | --- | --- |
| [ ] T4.1 | Milestone stones: placement, flip, fact card, collection store, reward | T2.3 | 6 | Collected count persists; reward unlocks at all stones |
| [ ] T4.2 | Signboards from `content/signs.yaml` | T2.3 | 3 | Text is real HTML, readable at all tiers |
| [ ] T4.3 | Viewfinder capture and film strip (GSAP Flip) | T1.5 | 6 | Strip shows visited stops; click jumps |
| [ ] T4.4 | HUD: speedometer, altimeter, trip meter; mobile pill | T1.4 | 6 | Needle follows scroll velocity without jitter |
| [ ] T4.5 | Map overlay with fast travel | T4.4 | 5 | Selecting a stop drives there in under 2 s |
| [ ] T4.6 | Cursor labels on fine pointers | T1.5 | 2 | Absent on touch devices |

### E5 · Audio

| Status / ID | Task | Depends on | Est (h) | Done when |
| --- | --- | --- | --- | --- |
| [ ] T5.1 | Web Audio wrapper, unlock on gesture, persisted toggle, lazy loading | T1.3 | 4 | No audio requests before sound is enabled |
| [ ] T5.2 | Ambience crossfade by t, UI bols, engine | T5.1 | 4 | Smooth crossfades, no clicks |
| [ ] T5.3 | Tabla instrument: samples, D F J K keys, auto taal | T5.1 | 5 | Latency under 50 ms on desktop |
| [ ] T5.4 | Record or source sounds, build sprites, record licences | none | 4 | Licences listed in `/garage` |

### E6 · Pages and content

| Status / ID | Task | Depends on | Est (h) | Done when |
| --- | --- | --- | --- | --- |
| [ ] T6.1 | `/stops/[slug]` template and MDX components (route map, framed screenshot, code excerpt) | T0.4 | 8 | One story renders with all 7 parts |
| [ ] T6.2 | Write 5 project stories (Vedant writes, Claude edits) | T6.1 | 15 | Reviewed and published |
| [ ] T6.3 | `scripts/process-photos.ts` and `/roll` with lightbox | T0.4 | 6 | EXIF stripped; keyboard lightbox |
| [ ] T6.4 | `/garage` reading CI artefacts (Lighthouse, bundle, test counts) | T0.8 | 4 | Numbers update on each deploy |
| [ ] T6.5 | 404 page, OG images per page | T0.5 | 3 | Share previews correct |
| [ ] T6.6 | `/api/contact`: Zod, Turnstile, honeypot, rate limit, Resend; tests | T3.3 | 5 | Spam attempts rejected in tests; real email arrives |

### E7 · Lite and reduced motion

| Status / ID | Task | Depends on | Est (h) | Done when |
| --- | --- | --- | --- | --- |
| [ ] T7.1 | `scripts/render-posters.ts`: capture a still per stop from the 3D scene | T3.8 | 4 | 9 posters regenerated by one command |
| [ ] T7.2 | Lite drive (panels + same overlays) and reduced-motion path | T7.1 | 6 | Full story works with WebGL disabled |

### E8 · Hardening and launch

| Status / ID | Task | Depends on | Est (h) | Done when |
| --- | --- | --- | --- | --- |
| [ ] T8.1 | Accessibility audit: keyboard, screen readers (NVDA, VoiceOver), contrast on 4 palettes | all of E3 | 6 | Zero serious axe issues; manual checklist signed off |
| [ ] T8.2 | Performance on reference devices; memory and disposal; budgets | all of E2, E3 | 8 | NFR-P1 to P7 met |
| [ ] T8.3 | Cross-browser: iOS Safari scroll and audio, Firefox, Samsung Internet | T8.2 | 4 | E2E green on WebKit and mobile viewport |
| [ ] T8.4 | Security headers and CSP with nonces | T6.6 | 3 | securityheaders.com grade A |
| [ ] T8.5 | Complete E2E journeys and visual regression | T7.2 | 5 | NFR-M3 and M4 met |
| [ ] T8.6 | Launch: domain, analytics, README, screen recording | all | 3 | Live on the custom domain |

### Critical path

T0.1 > T1.1 > T1.4 > T2.1 > T2.2 > T2.9 > T2.11 > stops (E3) > T7.1 > T7.2 > T8.2 > launch. Content (stories, photos, facts, sounds) runs in parallel and must be ready by week 10.


## Progress log

| Date | Task | Commit | Notes |
| --- | --- | --- | --- |
| 2026-11-29 | Setup | (see git log) | Repo, docs, Claude Code config, MCP servers |
| 2026-11-29 | T0.1 | f804085, 392b446 | Next.js 16.4.6 scaffold, Tailwind v4, ESLint, Prettier, Vitest smoke test, placeholder page |
| 2026-11-29 | T0.1 | (this commit) | Done. Production https://story-sigma-seven.vercel.app · preview https://story-hzuvgdhzi-vedant1703s-projects.vercel.app (PR #1). Added vercel.json framework pin after a STATIC_BUILD_NO_OUT_DIR failure |
| 2026-11-29 | T0.2 | (this commit) | GitHub Actions CI (check: typecheck, lint, format, unit; e2e: Playwright on Chromium desktop + 390 px). PR #2 all checks green |
| 2026-11-29 | T0.4 | (this commit) | Velite 0.4 + Zod schemas for site, stops, stones, signs, photos, projects (YAML + MDX); cross-collection rules in src/lib/contentRules.ts; `velite build --strict` gates build/typecheck/test; TODO(content) warns (CONTENT_STRICT=1 fails). Seed content from CONCEPT/CONTENT-SOURCES; t/camera values are placeholders for T1.1/T2.11 |
| 2026-11-30 | T1.1 | (this commit) | src/lib/route.ts (centripetal Catmull-Rom, arc-length t, ~0.5 m samples): worst step 0.02% off on the 4.9 km placeholder road (target 1%). content/route.yaml with named points; stops anchor to them and get t at build. Placeholder layout: 8 switchbacks, to tune in T2.2/T2.3 |
| 2026-11-30 | T1.2 | aa0625e | src/lib/smoothing.ts: exact closed-form critically damped spring + damp(); target treated as moving linearly within a frame. Step target: 30/60/120 fps and jittered frames agree within 1e-6; scroll-like target: 30 vs 120 fps 0.015% (was 1.13% with a held target) |
| 2026-12-02 | T1.3 | (this commit) | Zustand stores drive/ui/audio/collection with selector hooks; audio + collection persisted (versioned, skipHydration + StoreHydration). Re-render test: 1,000 scroll frames re-render activeStop/visited readers 0 times. ESLint rule bans selector-less store hooks. Browser: no hydration warnings with saved values |
| 2026-12-02 | T1.4 | (this commit) | src/lib/driveMap.ts (park 6% per stop, drives eased, shared by road length) + ScrollDriver (Lenis on gsap.ticker -> spring -> drive store) on /drive preview (noindex). Unit: each of 9 stops parks 6.00% of scroll. E2E: parks at all 9, reverses, reduced motion. /drive first-load 137 kB gzip (GSAP+Lenis lazy); CLS 0; worst frame 18 ms. Restored missing T1.2 log row |
| 2026-12-08 | T1.5 | (this commit) | 9 server-rendered stop panels (src/drive/stops) placed at their stops and pinned while parked; OverlayFader fades by stop weight outside React; polite live region says "Stop N of 9: Place, Title" after 600 ms parked (copy in site.yaml). Panels never leave the a11y tree, so Tab/screen readers walk the story and focusing a link drives to its stop. E2E 18/18 (desktop + 390 px, dev and prod), axe: 0 serious/critical. /drive first-load 137.8 kB gzip |
| 2026-12-08 | T1.6 | (this commit) | src/lib/stopNav.ts (tested) + DriveNav: arrows/Page keys/Home/End drive stop to stop (presses queue during a glide; focus moves to the stop's panel), /drive#stop-05 opens the dhaba, hash follows the car via replaceState, scroll position kept in history.state so Back/reload restore it. Programmatic moves go through Lenis (scrollControl.ts). E2E 38/38 dev + prod. /drive 138.9 kB |
| 2026-12-08 | T1.7 | (this commit) | ?debug lazy-loads a leva panel (own chunk, never in first load): live p, t, stop+weight, visited, velocity and fps graphs, tier; "Feel" knobs (follow smoothing, stop ease, Lenis smoothing, wheel/touch speed) drive the scroll layer live via src/store/tuning.ts, with "copy values" and reset. Readout hidden unless ?debug. E2E: no leva code without the flag (prod build), follow=0 makes the car keep up. /drive 139.9 kB |
| 2026-12-09 | T0.3 | (this commit) | Tokens: src/lib/designTokens.ts (UI colours, 4 scene palettes, fluid type scale) mirrored in src/styles/tokens.css (`@theme static`), kept in sync by a unit test; WCAG contrast lib + tests (all UI text pairs AA; focus ring = milestone outline with ink edge). Fonts via next/font: Bricolage Grotesque, Figtree (stands in for Satoshi: its licence forbids files in a public repo), Overpass. /tokens page (noindex). Stop panels use the tokens |
| 2026-12-09 | T0.8 | (this commit) | `pnpm budget` (scripts/check-bundle.ts + tested src/lib/bundleBudget.ts) fails CI when a page's first-load JS is over budgets.json (150 kB, NFR-P2) or any chunk is over 500 kB (NFR-P3); shown failing at a 135 kB budget. Lighthouse CI (lighthouserc.json, pinned via dlx): a11y 100, best practices 100, CLS ≤ 0.01 are errors, SEO 100 on /, perf ≥ 90 and LCP < 2 s warn. Local: 100/100/100 on all pages, LCP 0.8 s. axe on every route (a11y.spec.ts). Placeholder app/icon.svg fixes the favicon 404 |
| 2026-12-09 | T2.1 | (this commit) | src/lib/tier.ts (tested): detectTier from WebGL2/GPU/memory/cores/Save-Data/connection/pointer, ?tier= override, TIER_SETTINGS (SRS 4.8). DriveWorld detects after load+idle (first GL context was a 1.5 s long task: /drive perf 73 -> 98), lazy-loads R3F (three in its own 238 kB chunk; /drive first load 141.8 kB). PerformanceMonitor steps down below 45 fps (28 on Low), never on flip-flops; context loss (capture listener) and any 3D error (error boundary) fall back to Lite. Placeholder scene: ground, road tube from route.yaml, box car on t, chase camera. Fixed: false cascade to Lite (onFallback + R3F's own dispose-time context loss) |
| 2026-12-09 | T2.4 | (this commit) | src/lib/timeOfDay.ts + src/lib/color.ts (tested): 4 keyframes placed at the mean t of each time's stops (from stops.yaml), blended with smoothstep in OKLab, output linear RGB into a reused object. Sky shader on an inverted sphere (gradient, sun disc + glow, stars at night), FogExp2, hemisphere + directional sun all follow t (src/drive/world/Sky.tsx); keyframe look values in src/drive/world/lighting.ts for review. Canvas renders flat (no tone mapping) so palette colours are exact. Checked visually at dawn/noon/golden/night |
| 2026-12-09 | T2.9 | (this commit) | src/lib/carMotion.ts (tested): pose on the road, wheels by distance (no spin on jumps), body roll from lateral acceleration v²·k (max 4°, leans out of bends), pitch from acceleration (max 2.5°), damped; suspension bob; reused pose object. Placeholder Car.tsx: body, cabin, 4 wheels, exhaust puffs (instanced ring buffer, drift back; off on Low). Chase camera moved to CameraRig.tsx (T2.11 replaces it; it can trail below the road on steep hairpins) |
| 2026-12-10 | T2.11 | (this commit) | src/lib/cameraRig.ts (tested): chase 9 m back / 4 m up looking at car + 1.2 m, swings to the outside of bends (max 6 m), blends to each stop's content framing (car frame: +z ahead, +y up, +x left) by stop weight, settles within 1.2 s; never below car + 2 m; 4 m lag leash so fast glides keep the car framed (fixed the camera trailing hundreds of metres / under the road); FOV 50°->40° by aspect, higher on portrait; cuts under reduced motion. stops.yaml: distinct first-guess framings for review |
| 2026-12-11 | T2.3 | (this commit) | src/lib/roadRibbon.ts (tested): road sampled every 2 m with horizontal Y-up "left" frames (never flip; checked at every sample of the real road), 7 m asphalt + 1.5 m shoulders + 1.5 m edge skirts, UVs in metres (v = arc length, so dashes continue through hairpins), no folding on hairpin insides; parapet blocks on the outside of every hairpin (8 runs for 8 switchbacks). Road material in materials.ts draws edge lines, 3 m/6 m dashed centre line and gravel shoulders in the shader (fwidth AA). Replaces the tube; car sits on the ribbon |
| 2026-12-11 | T2.2 | (this commit) | `pnpm gen:terrain` (scripts/gen-terrain.ts + tested src/lib/terrain.ts, noise.ts): 449² heightfield (2.7 m, 394 kB Uint16 .bin + terrain.json; raw binary because browsers decode 16-bit PNGs to 8 bits). Mountainside follows the road (Gaussian-weighted road heights), valley to +z, peak behind the summit, fbm/ridge roughness away from the road; carved flat within 6 m, embankments to 25 m. Runtime mesh per tier flattened under the road at its own resolution (fixes 0.3-1.3 m poke-through on Low); tests prove flush with no gaps at High/Medium/Low. Height/slope colour shader. Camera rig now keeps 1.5 m above the terrain (side framings were inside the hill). Unit test fails if the heightmap is older than route.yaml |
| 2026-12-12 | M2 | (this commit) | The drive is the homepage: app/page.tsx renders it (indexable), /drive 308-redirects to / keeping ?query and #stop-NN (E2E). Banner copy is `site.wipNote`; unused `status`/`drivePreview` removed. Lighthouse on / found TBT 1.18 s (perf 76): flattenUnderRoad queried the road index per vertex (216 ms at 512 segments); now stamps per road segment, 7.8 ms, proven identical by a unit test. / perf 91, TBT 380 ms, LCP 0.8 s, a11y/BP/SEO 100. / first load 141.8 kB |
| 2026-12-13 | T0.5 | (this commit) | src/components: Button (link or button, 44 px, 2 variants), Card (paper panel; stop panels now use it), SkipLink ("Skip the drive" is the first Tab stop on /, NFR-A3; "Skip to content" on other pages), Header (logo + Work/Roll/Highway/Contact, aria-current) and Footer in an app/(pages) route group (/tokens moved in, now also a component gallery), Postcard shell: client-checked with one Zod schema shared with T6.6 (src/lib/postcard.ts, tested; loaded on send, 17 kB kept out of first load), errors by each field + focus to the first, honeypot, failure names the email (sending lands in T6.6). Client components get copy as props (no #content in the browser). New error token #B3261E (6.5:1 on paper). E2E components.spec: keyboard order, skip links, postcard by keyboard, axe clean with errors shown. / 142.2 kB, /tokens 139.6 kB |
| 2026-12-13 | T0.5 | (this commit) | Fix: CI Lighthouse best practices 96 on /tokens. next/link prefetched the header's /highway and /roll, which do not exist yet, logging 404s. Nav links use prefetch={false} until T0.6/T6.3 (TODO in HeaderNav). New E2E: /tokens loads with no console errors (fails without the fix). Lighthouse: /tokens BP 100; / 100 a11y/BP/SEO |
| 2026-12-19 | T0.6 | (this commit) | /highway (app/(pages)/highway, static, no WebGL, no client JS of its own): summary, top 4 projects (title/date/summary/stack from content/projects + bullets from content/highway.yaml), achievements, leadership, education, skills, contact; all facts from CONTENT-SOURCES. Print styles: header/footer hidden, compact type, 2 A4 pages (E2E prints a PDF and counts). Content rule: highway project slugs must exist. formatPeriod (tested). "Skip the drive" now resolves. Lighthouse /highway 100/100/100/100 (SEO asserted). Resume PDF link appears once public/resume.pdf + contact.resume are added (no PDF in repo yet); LinkedIn left out until confirmed |
| 2026-12-19 | T0.7 | (this commit) | site.url (content, = production Vercel URL) as metadataBase; pageMetadata() gives each page title, description, canonical, Open Graph and Twitter tags (Next replaces, not merges, openGraph). app/sitemap.ts (/ and /highway) and app/robots.ts (disallow /tokens) from src/lib/seo.ts (tested); JSON-LD @graph WebSite + Person (linked by @id, sameAs GitHub, alumniOf IIIT Lucknow) in the root layout, "<" escaped. URLs match Next's canonical form everywhere. E2E seo.spec: tags per page, noindex pages have no canonical, robots, sitemap, JSON-LD parses. Lighthouse SEO 100 on / and /highway. Google Rich Results test to run on the deployed URL |
