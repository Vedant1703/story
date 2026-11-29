# Switchbacks — SRS & Implementation Plan

Version 1.0 · 29 Nov 2026 · Owner: Vedant Kulkarni

This document specifies the 3D "Switchbacks" portfolio for Vedant Kulkarni and breaks the build into tasks small enough to hand to Claude Code one at a time.

## 1. Introduction

### 1.1 Purpose

This Software Requirements Specification (SRS) defines what the Switchbacks portfolio must do and how well, so it can be built incrementally with Claude Code and checked against clear acceptance criteria. It follows the structure of IEEE 830 / ISO 29148, trimmed for a one-person project.

### 1.2 Product scope

Switchbacks is a personal portfolio website for Vedant Kulkarni. Its homepage is a scroll-driven 3D drive up a stylised Himalayan road; nine stops reveal his story, projects and personality. Secondary pages hold project stories, a photo roll, a fast recruiter view and a "how this was built" page. Goals:

1. Showcase frontend and 3D engineering at a high bar.
2. Tell a personal story that makes visitors explore further.
3. Convert interest into contact (postcard form, links, resume).
4. Stay fast, accessible and usable on mid-range phones.

Out of scope for v1: a CMS admin UI, user accounts, comments, a blog engine beyond MDX notes, multi-language content.

### 1.3 Definitions

| Term | Meaning |
| --- | --- |
| Drive | The homepage experience: scroll progress moves the car along the road |
| Stop | One of nine chapters at fixed positions on the road (00 Ignition ... 08 Summit) |
| Progress `p` | Normalised drive position 0..1, derived from scroll |
| `t` | Position along the road spline, 0..1 (smoothed from `p`) |
| Tier | Rendering quality level: High, Medium, Low (3D) or Lite (2.5D, no WebGL) |
| Highway | The `/highway` recruiter route: static, fast, printable |
| Milestone stone | A clickable roadside fact card |
| HUD | Fixed dashboard: speedometer, altimeter, trip meter, sound, map |
| FR / NFR | Functional / non-functional requirement |

### 1.4 References

- Concept doc: "Vedant Kulkarni — Portfolio Concept: Switchbacks" (stops, devices, design system).
- d-a-d.gr teardown (motion and performance patterns to reuse: Lenis on the GSAP ticker, lite mode, progressive enhancement).
- Vedant's resume and the BawarchiAI and SlayerConnect repositories.

## 2. Overall description

### 2.1 User classes

| User | Goal | Must get |
| --- | --- | --- |
| Recruiter / hiring manager | Judge fit in 1-3 minutes | Name, role, top projects, resume, contact; via Highway in one click |
| Engineer / tech lead | Judge depth | Project stories with architecture, code excerpts, `/garage` metrics |
| Curious visitor / peer | Enjoy and share | The full drive, facts, photos, tabla |
| Assistive-technology user | Same information | Complete content without 3D, keyboard operable, screen-reader friendly |

### 2.2 Operating environment

- Browsers: last 2 versions of Chrome, Edge, Firefox, Safari (macOS and iOS 17+), Samsung Internet.
- Devices: desktop and laptop (1280-2560 px), tablets, phones from 360 px wide. Reference low-end device: a 4 GB RAM Android phone on 4G.
- WebGL 2 required for 3D tiers; everything else works without it.

### 2.3 Key technical decisions (fixed for v1)

| Area | Decision |
| --- | --- |
| Framework | Next.js 16 App Router, React 19, TypeScript (strict), Node 22 LTS, pnpm |
| Styling | Tailwind CSS v4 + CSS custom properties for tokens |
| 3D | three.js via React Three Fiber v9 + drei; postprocessing via `@react-three/postprocessing` |
| World generation | **Procedural in code**: terrain heightfield from noise, road as a spline, trees instanced. Only the car and a few hero props are hand-modelled (Blender, glTF). This removes the need for a 3D artist for most of the world |
| Props | Hand-modelled or CC0 low-poly packs (e.g. Kenney, Quaternius), restyled to the palette; licences recorded in `/garage` |
| Motion and scroll | GSAP (ScrollTrigger, SplitText, Flip, MotionPath, DrawSVG) + Lenis driven by `gsap.ticker` |
| State | Zustand (drive, ui, audio, collection stores) |
| Content | MDX + typed frontmatter via Velite (Zod schemas) |
| Audio | Web Audio API with a small wrapper (no library) |
| Contact | Next.js Route Handler + Resend email API + Cloudflare Turnstile + honeypot |
| Testing | Vitest, Playwright, `@axe-core/playwright`, Lighthouse CI |
| Hosting | Vercel (Analytics + Speed Insights) |

### 2.4 Constraints and assumptions

- Solo developer, part-time (about 15-20 h/week), using Claude Code.
- No brand logos or real car models (design an original car).
- All personal facts, photos and numbers are supplied and approved by Vedant; BawarchiAI is credited as a team project.
- Photos are published with EXIF location data removed.
- Content is English only for v1.

## 3. Functional requirements

Priorities: **M** = must for v1, **S** = should for v1, **C** = could, later. Each FR is testable as written.

### 3.1 Drive engine

| ID | Requirement | P |
| --- | --- | --- |
| FR-D1 | Scrolling the homepage maps to drive progress `p` (0..1); the car's spline position `t` follows `p` with a critically damped smoothing (no jumps, no overshoot) | M |
| FR-D2 | The car eases to a stop at each of the 9 stop positions (a dwell zone of about 6% of scroll per stop) and accelerates between stops | M |
| FR-D3 | Scrolling up drives the car back down; all stop scenes reverse | M |
| FR-D4 | A chase camera follows the car; at each stop it blends to that stop's framing within 1.2 s | M |
| FR-D5 | Time of day (sky, sun, fog, light colours) is a function of `t` with 4 keyframes: dawn, noon, golden hour, night | M |
| FR-D6 | Car headlights turn on when ambient light falls below a threshold | S |
| FR-D7 | Deep links `/#stop-03` etc. scroll to and open that stop; the URL hash updates as stops are reached (replaceState, no history spam) | S |
| FR-D8 | Returning from a project page restores the previous drive position | S |

### 3.2 Stops

| ID | Stop | Requirement | P |
| --- | --- | --- | --- |
| FR-S0 | 00 Ignition | Title, one-line intro, "Start the drive" and "Take the highway" buttons; holding Space or the rev button animates the speedometer (and engine sound if enabled) | M |
| FR-S1 | 01 Learner's road | SlayerConnect billboard with screenshot and link; L-plate peels off when the stop is passed | M |
| FR-S2 | 02 Town | Three signboard panels: Studying, How I work, Off the road; interest icons open fact cards | M |
| FR-S3 | 03 Checkpoint | Token-bucket simulation: vehicles pass the barrier at a configurable rate; "Honk" adds vehicles; overflow shows a 429 sign; "Control room down" toggle demonstrates fail-open; links to Sentinel story, GitHub, live | M |
| FR-S4 | 04 Crossroads | Compass needle settles on a score with four signal bars; a convoy of 10+ cars joins; mentoring note; link to Compass story | M |
| FR-S5 | 05 Dhaba | Forecast chart draws; pots resize; tiffins load into an NGO van that drives off; Seraphim note; link to BawarchiAI story with team credit | M |
| FR-S6 | 06 Toll plaza | "Tap twice" button runs a scripted race showing one charge and one idempotent replay; receipt prints an audit line; 599-dot test strip; link to CashPilot story | M |
| FR-S7 | 07 Rally stage | Results board (DevMatrix 1st, Reckon 7.0 1st, Flipkart GRiD semifinal); rating ridges built from LeetCode and Codeforces history data | M |
| FR-S8 | 08 Summit | Photo prints (open `/roll`), playable tabla (pointer and keys D F J K), postcard contact form, social links, resume link | M |
| FR-S9 | All stops | Each stop has an HTML overlay (title, text, controls, links) that is the source of truth for content and accessibility | M |

### 3.3 Personality devices and HUD

| ID | Requirement | P |
| --- | --- | --- |
| FR-P1 | 7-12 milestone stones placed along the road; clicking or pressing Enter flips one and shows its fact card; collected count is stored in localStorage | M |
| FR-P2 | Collecting all stones unlocks a reward (hidden photo or wallpaper download) | C |
| FR-P3 | Road signboards with Vedant's lines appear at defined `t` positions, readable as HTML text | M |
| FR-P4 | Viewfinder capture plays on first arrival at each stop and adds a print to a film strip; film strip is clickable to jump to stops | S |
| FR-P5 | HUD shows speedometer (scroll velocity), altimeter (from `t`), trip meter (stops visited), sound toggle and map button | M |
| FR-P6 | Map overlay shows the route with all stops; selecting one drives there (fast travel) | S |
| FR-P7 | Custom cursor label ("Honk", "Flip", "Play") on fine pointers only | C |

### 3.4 Pages

| ID | Requirement | P |
| --- | --- | --- |
| FR-G1 | `/highway`: static recruiter page with summary, top 4 projects, skills, achievements, contact, resume PDF; printable; no WebGL | M |
| FR-G2 | `/stops/[slug]`: project story pages from MDX, using the 7-part travel-journal template | M |
| FR-G3 | `/roll`: photo contact sheet with lightbox, captions, keyboard navigation | S |
| FR-G4 | `/garage`: stack, credits and licences, live Lighthouse and bundle numbers from CI artefacts | S |
| FR-G5 | Custom 404 ("Wrong turn") with a link back to the road | S |
| FR-G6 | Shared header (logo, Work, Roll, Highway, Contact) and footer on secondary pages | M |

### 3.5 Content and data

| ID | Requirement | P |
| --- | --- | --- |
| FR-C1 | All copy for stops, stones and signs lives in typed content files (`content/`), not in components | M |
| FR-C2 | LeetCode and Codeforces ratings and GitHub stats are fetched at build time and revalidated daily; on failure the last snapshot in the repo is used | S |
| FR-C3 | Photos are processed to AVIF/WebP at fixed widths with blur placeholders; EXIF stripped | M |

### 3.6 Contact

| ID | Requirement | P |
| --- | --- | --- |
| FR-K1 | Postcard form fields: name, email, message; client and server validation (Zod) | M |
| FR-K2 | Spam protection: Turnstile token verified server-side + hidden honeypot + per-IP rate limit (yes, a token bucket) | M |
| FR-K3 | Successful send emails Vedant via Resend and shows the stamp animation; failures show a retry message and the email address | M |

### 3.7 Audio

| ID | Requirement | P |
| --- | --- | --- |
| FR-A1 | Sound is off by default; one toggle; preference persisted | M |
| FR-A2 | Ambient beds crossfade by `t` (birds, wind, fire); UI bols on interactions; tabla samples for the summit | S |
| FR-A3 | Audio files load only after the user enables sound | M |

### 3.8 Tiers and fallbacks

| ID | Requirement | P |
| --- | --- | --- |
| FR-T1 | On load, pick a tier from device signals (WebGL 2 support, GPU renderer, `deviceMemory`, cores, Save-Data, connection type); allow a `?tier=` override with values high, medium, low or lite | M |
| FR-T2 | At runtime, drei `PerformanceMonitor` lowers the tier on sustained frame drops (never raises above the initial tier) | M |
| FR-T3 | Lite tier renders the drive as 2.5D illustrated panels (pre-rendered stills) with the same overlays and interactions where possible | M |
| FR-T4 | `prefers-reduced-motion`: no camera motion or auto-animations; stops are shown as static scenes with all content and controls | M |

## 4. 3D world specification

The world is mostly generated by code from a few parameters, so it can be tuned without a 3D artist; only the car and a handful of hero props are modelled by hand.

### 4.1 Units and layout

- 1 world unit = 1 metre. World footprint about 1,200 x 1,200 m; the mountain rises about 450 m. HUD altitudes are this height x 10 (decorative).
- The road climbs one face of the mountain in 8 switchbacks, so the camera always has a valley view on one side.

### 4.2 Road

- `CatmullRomCurve3` (centripetal) through about 20 named control points from `content/route.yaml`. Each stop names the control point it sits on (`anchor` in `content/stops.yaml`); the content build works out its `t` from that, so reshaping the road keeps every stop on its bend.
- Ribbon mesh generated along the curve: 7 m asphalt, 1.5 m shoulders, Y-up frames (no banking flips). UVs run along the length for the dashed centre line and edge lines in the shader.
- Arc-length parameterisation so equal scroll gives equal distance (`curve.getUtoTmapping`).
- Low stone parapets on the valley side on hairpins (instanced).

### 4.3 Terrain

- Generated **at build time** by `scripts/gen-terrain.ts`: fbm simplex noise + a large cone for the mountain + ridge noise; then carved to the road (flatten within 6 m of the spline, blend embankments to 25 m). Output: 16-bit heightmap PNG + a small JSON of bounds. Runtime loads it and displaces a plane (segments depend on tier).
- Terrain shader colours by height and slope: meadow > pine soil > rock > snow, with a hand-tuned band noise so edges look painted, not procedural.
- Background: 3-4 flat "poster ridge" layers (painted silhouettes on large planes) fading into fog for the travel-poster depth.

### 4.4 Vegetation and props

- Pines: 2-3 low-poly variants as one `InstancedMesh` each, placed by Poisson-disk sampling on slopes under 35 degrees, kept 4 m off the road; gentle wind sway in the vertex shader.
- Per-stop prop sets (from CC0 packs or Blender): billboard (01), town buildings and festival banner (02), barrier gate and booth (03), signpost (04), dhaba with stove, pots and van (05), toll booth (06), rally arch and stage board (07), prayer flags, tent, campfire, tabla (08). Each set lazy-loads as the car approaches.
- Milestone stones and signboards are instanced or tiny meshes with HTML overlays for text.

### 4.5 Car

- Original low-poly design in Blender, under 15k triangles, exported glTF + Draco (under 300 KB). Named nodes: `body`, `wheel_fl/fr/rl/rr`, `lights_front`, `plate`.
- Motion: wheels rotate by distance travelled; body rolls with lateral acceleration (max 4 degrees) and pitches on acceleration; small suspension bob from noise; exhaust puffs at idle (sprite particles).
- Headlights: two spotlights enabled below the light threshold (High and Medium tiers); emissive only on Low.

### 4.6 Camera rig

- Chase mode: target = car position + 1.2 m up; camera = car - forward x 9 m + up x 4 m, smoothed with a critically damped spring; on hairpins it swings outward to reveal the valley.
- Stop mode: each stop defines a camera offset and look target in `content/stops.yaml`; the rig blends chase to stop framing by the stop's dwell weight (0..1).
- Field of view 40-50 degrees by aspect ratio; portrait phones get a higher, wider framing.

### 4.7 Sky, light and look

- Sky: a shader on a large inverted sphere: zenith-to-horizon gradient, sun disc and glow, stars and a moon at night. All colours from 4 keyframes (dawn, noon, golden, night) interpolated by `t`.
- Lights: hemisphere light + one directional sun whose angle and colour follow the keyframes; shadows only on High (2048 map, frustum following the car).
- Fog: exponential, colour from keyframes; strong enough to give flat poster layers.
- Materials: toon shading with a 3-step gradient ramp; flat colours from the palette; no PBR textures.
- Post-processing: outlines on near objects (High), film grain, subtle vignette and colour grade (High and Medium), none on Low.

### 4.8 Quality tiers

| Setting | High | Medium | Low | Lite |
| --- | --- | --- | --- | --- |
| Pixel ratio cap | 2 | 1.5 | 1 | n/a |
| Terrain segments | 512 x 512 | 256 x 256 | 128 x 128 | n/a |
| Pines | 4,000 | 2,000 | 700 | n/a |
| Shadows | Yes | No | No | n/a |
| Post-processing | Outline, grain, grade | Grain, grade | None | n/a |
| Headlights | Spotlights | Spotlights | Emissive | n/a |
| Rendering | WebGL 2 | WebGL 2 | WebGL 2 | 2.5D image panels |

## 5. Non-functional requirements

These are the gates every milestone must pass; CI enforces the measurable ones.

### 5.1 Performance

| ID | Requirement |
| --- | --- |
| NFR-P1 | Largest Contentful Paint under 2.0 s on the reference phone (4G); the ignition poster is the LCP element, never the canvas |
| NFR-P2 | JavaScript before the 3D world starts loading: under 150 kB gzip |
| NFR-P3 | Total 3D payload (terrain, car, props, textures): under 3 MB, streamed per stop; nothing over 500 kB in one request |
| NFR-P4 | Frame rate: 60 fps on a mid-range laptop (High/Medium), at least 30 fps on the reference phone (Low), else drop to Lite |
| NFR-P5 | Cumulative Layout Shift 0; Interaction to Next Paint under 200 ms |
| NFR-P6 | Memory: under 400 MB GPU + JS heap on High; all geometries, materials and textures disposed on route change |
| NFR-P7 | Lighthouse mobile scores: Performance 90+, Accessibility 100, Best Practices 100, SEO 100 on `/`, `/highway` and one story page |

### 5.2 Accessibility (WCAG 2.2 AA)

| ID | Requirement |
| --- | --- |
| NFR-A1 | All content and actions exist in HTML; canvases are `aria-hidden` |
| NFR-A2 | Full keyboard operation: Tab order follows stops; arrow keys / Page Down move to next stop; visible focus ring in `--milestone` colour |
| NFR-A3 | A "Skip the drive" link is the first focusable element and goes to `/highway` |
| NFR-A4 | Colour contrast at least 4.5:1 for text (3:1 for large text and UI) on all four time-of-day palettes |
| NFR-A5 | `prefers-reduced-motion` honoured (FR-T4); no flashing above 3 per second |
| NFR-A6 | Live regions announce stop changes ("Stop 3 of 9: The checkpoint") and interaction results ("429, too many vehicles") |
| NFR-A7 | Zero serious or critical axe violations in CI |

### 5.3 Compatibility

- NFR-C1: Works in browsers listed in 2.2, including iOS Safari (test touch scrolling and audio unlock).
- NFR-C2: Handles WebGL context loss by falling back to Lite without a crash.
- NFR-C3: Layout works from 360 px to 2560 px wide, portrait and landscape.

### 5.4 SEO and sharing

- NFR-S1: Server-rendered titles, descriptions, canonical URLs, Open Graph images per page (generated with `next/og` in the poster style).
- NFR-S2: JSON-LD: Person, WebSite, CreativeWork for each project.
- NFR-S3: Sitemap and robots; the drive's text content is crawlable HTML.

### 5.5 Security and privacy

- NFR-X1: Content Security Policy with nonces, HSTS, `Referrer-Policy`, `Permissions-Policy`; no secrets in client bundles.
- NFR-X2: Contact endpoint: Zod validation, Turnstile verification, honeypot, per-IP rate limit, no message stored beyond the email.
- NFR-X3: Photos EXIF-stripped; privacy-friendly analytics only (Vercel Analytics, no cookies).

### 5.6 Maintainability and quality

- NFR-M1: TypeScript strict, ESLint + Prettier, no `any` in app code.
- NFR-M2: Unit tests for all pure logic (simulations, smoothing, tier detection, keyframe interpolation, content schemas): 80%+ coverage of `src/lib`.
- NFR-M3: Playwright journeys: full scroll to summit, keyboard-only run, highway, contact form (mocked), reduced motion; run on Chromium, WebKit and a mobile viewport.
- NFR-M4: Visual regression snapshots of each stop in Lite tier (deterministic) and of `/highway`.
- NFR-M5: Every PR runs typecheck, lint, unit, e2e, axe, Lighthouse CI and a bundle-size check.

## 6. Architecture

One Zustand store is the single source of truth for drive progress; the scroll layer writes it, and the 3D scene, HUD, overlays and audio only read it. That separation keeps the 3D canvas, the HTML and tests independent.

```text
WRITERS                      STORE                          READERS
Scroll (Lenis + GSAP) ──┐                               ┌──> 3D scene (R3F): terrain, car, camera
Keyboard / map ─────────┼──>  Drive store (Zustand)  ───┼──> HTML overlays: copy, controls, a11y
Deep link / restore ────┘     p, t, velocity            ├──> HUD: speed, altitude, map
                              activeStop, stopWeight    └──> Audio: ambience, tabla
                              visited, tier, sound
                                     ^
                         Content (Velite + Zod): stops, stones, signs, route
```

The tier manager sits beside the store and decides how much the 3D scene draws; it never changes what the overlays say.

### 6.1 Folder structure

```text
switchbacks/
  app/
    layout.tsx               fonts, tokens, header, analytics
    page.tsx                 the drive (server: poster + overlays; client: <Drive/>)
    highway/page.tsx         recruiter view
    stops/[slug]/page.tsx    project stories (MDX)
    roll/page.tsx            photo roll
    garage/page.tsx          how it was built
    api/contact/route.ts     postcard form handler
    opengraph-image.tsx      poster-style OG images
    not-found.tsx            "Wrong turn"
  src/
    drive/                   client-only drive experience
      Drive.tsx              mounts canvas + overlays, picks tier
      scroll/                Lenis + GSAP setup, progress writer, stop snapping
      world/                 R3F: Scene, Terrain, Road, Pines, Car, CameraRig, Sky, Lights, Post
      stops/                 one folder per stop: 3D props + overlay + interaction logic
      hud/                   Speedometer, Altimeter, TripMeter, MapOverlay, FilmStrip
      devices/               MilestoneStone, Signboard, Viewfinder
      lite/                  2.5D fallback panels
    lib/                     pure logic (unit-tested)
      route.ts               curve, arc-length, stop t values
      smoothing.ts           damped springs
      timeOfDay.ts           keyframe interpolation
      tier.ts                device detection + runtime downgrade
      tokenBucket.ts         checkpoint simulation (also used by /api/contact)
      tollRace.ts            scripted idempotency race
    store/                   zustand: drive, ui, audio, collection
    audio/                   Web Audio wrapper, sprite maps
    components/              shared UI (Button, Card, Postcard, Header)
    styles/                  tokens.css, globals.css
  content/
    site.yaml                site-wide copy (name, title, description)
    stops.yaml               copy, camera framings, t positions per stop
    stones.yaml              milestone facts
    signs.yaml               signboard lines
    route.yaml               road control points (named; stops anchor to them)
    projects/*.mdx           project stories
    photos.yaml              captions and metadata
  public/
    models/                  car.glb, props-*.glb (Draco)
    terrain/                 heightmap.png, terrain.json
    posters/                 Lite stills, ignition poster
    photos/                  processed images
    audio/                   ambience + bols sprites
  scripts/
    gen-terrain.ts           build-time terrain
    fetch-stats.ts           LeetCode/Codeforces/GitHub snapshot
    process-photos.ts        resize, strip EXIF, blur placeholders
    render-posters.ts        capture Lite stills from the 3D scene (Playwright)
  tests/
    unit/  e2e/  visual/
  CLAUDE.md  docs/SRS.md  docs/TASKS.md
```

### 6.2 Core data models

```ts
type StopId = 'ignition'|'learner'|'town'|'checkpoint'|'crossroads'|'dhaba'|'toll'|'rally'|'summit';

interface Stop {
  id: StopId; index: number;          // 0..8
  anchor: string;                     // route control point id (content)
  t: number;                          // position on road, 0..1 (worked out from anchor at build)
  dwell: number;                      // share of scroll spent parked (~0.06)
  timeOfDay: 'dawn'|'noon'|'golden'|'night';
  title: string; kicker: string; body: string;  // overlay copy
  camera: { offset: [number, number, number]; lookAt: [number, number, number] };
  links?: { label: string; href: string }[];
  projectSlug?: string;
}

interface Stone { id: string; t: number; side: 'left'|'right'; label: string; distance: string; story: string; media?: string }
interface Sign  { id: string; t: number; side: 'left'|'right'; text: string }

interface DriveState {
  p: number; t: number; velocity: number;   // written by scroll layer
  activeStop: StopId | null; stopWeight: number;
  visited: Set<StopId>;
}
type Tier = 'high'|'medium'|'low'|'lite';
```

### 6.3 External interfaces

| Interface | Use | When | Failure handling |
| --- | --- | --- | --- |
| LeetCode GraphQL (public profile + contest history) | Ratings for rally ridge, stone facts | Build time + daily ISR | Use committed snapshot JSON |
| Codeforces API `user.rating` | Second ridge | Build time + daily ISR | Snapshot |
| GitHub REST API | Repo stars, last update for project pages | Build time + daily ISR | Snapshot; token in env |
| Resend | Send postcard email | On submit | Return error, show email address |
| Cloudflare Turnstile | Bot check | On submit | Reject submission |
| Vercel Analytics / Speed Insights | Usage and Web Vitals | Runtime | Non-blocking |

## 7. Milestones

Five milestones over about 15 weeks at 18-20 h/week (about 300 hours in total, see section 8). Each one ends with something deployed and usable, so the project never sits half-built.

1. **M1 · Foundation (end of week 2).** Repo, CI, tokens, content layer, shared UI, and a complete `/highway` recruiter page live on Vercel. *Already useful for applications.* Epic E0.
2. **M2 · Drive skeleton (week 4).** Scroll engine, store, overlays for all 9 stops, keyboard navigation, and a placeholder 3D world (grey terrain, road, box car, sky colours, chase camera). The whole story is readable end to end. Epic E1 + T2.1-T2.4, T2.9, T2.11.
3. **M3 · The world (week 8).** Real terrain look, pines, poster ridges, toon look, post-processing, the modelled car, asset streaming, tiers; stops 00-03 fully built; core HUD. Rest of E2 + T3.0-T3.3 + T4.4.
4. **M4 · The story (week 12).** Stops 04-08, milestone stones, signboards, viewfinder, map, audio and tabla, working contact form. Rest of E3, E4, E5, T6.6.
5. **M5 · Launch (week 15).** Project stories, photo roll, `/garage`, Lite fallback and reduced-motion path, accessibility and performance hardening, launch. E6, E7, E8.

Acceptance for each milestone: all its tasks meet their "done when", CI is green (including Lighthouse and axe budgets for the pages that exist), and it is deployed to production.

## 8. Task breakdown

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

| ID | Task | Depends on | Est (h) | Done when |
| --- | --- | --- | --- | --- |
| T0.1 | Init Next.js 16, TypeScript strict, pnpm, Tailwind v4, ESLint, Prettier; deploy to Vercel | none | 3 | Preview and production URLs live |
| T0.2 | GitHub Actions: typecheck, lint, Vitest, Playwright scaffold | T0.1 | 3 | PR shows all checks green |
| T0.3 | Design tokens (UI + 4 time-of-day palettes), fonts via `next/font`, type scale | T0.1 | 3 | Token page renders all colours and type sizes |
| T0.4 | Content layer: Velite + Zod schemas for stops, stones, signs, projects, photos | T0.1 | 4 | Invalid content fails the build with a clear error |
| T0.5 | Shared UI: Header, Footer, Button, Card, Postcard shell | T0.3 | 4 | Components keyboard-accessible, axe clean |
| T0.6 | `/highway` recruiter page with real content and resume PDF; print styles | T0.4, T0.5 | 4 | Readable in under 2 minutes; prints on 2 pages |
| T0.7 | SEO base: metadata, sitemap, robots, JSON-LD (Person, WebSite) | T0.6 | 2 | Rich-results test passes |
| T0.8 | Lighthouse CI, bundle-size budget, axe in CI | T0.2 | 3 | CI fails when a budget is broken |

### E1 · Drive core (no real 3D yet)

| ID | Task | Depends on | Est (h) | Done when |
| --- | --- | --- | --- | --- |
| T1.1 | `lib/route.ts`: curve from control points, arc-length mapping, stop `t` values | T0.4 | 4 | Unit tests: equal scroll gives equal distance (within 1%) |
| T1.2 | `lib/smoothing.ts`: critically damped spring, frame-rate independent | none | 2 | Tests at 30, 60, 120 fps give the same curve |
| T1.3 | Zustand stores: drive, ui, audio, collection | T0.1 | 2 | Store tests pass; no re-render storms (selectors) |
| T1.4 | Lenis on GSAP ticker; scroll length from stops; p to t mapping with dwell plateaus | T1.1-T1.3 | 5 | Car position parks at each stop for about 6% of scroll |
| T1.5 | Stop overlays: HTML panel per stop, enter/exit by stop weight, live-region announcement | T1.4 | 5 | All 9 overlays readable by scrolling and by screen reader |
| T1.6 | Keyboard stop navigation, hash deep links, restore position on return | T1.5 | 3 | E2E: `/#stop-05` opens the dhaba; back button restores |
| T1.7 | Debug panel (leva) with p, t, stop, fps, tier; enabled by `?debug` | T1.4 | 2 | Panel hidden in production unless flag set |

### E2 · 3D world

| ID | Task | Depends on | Est (h) | Done when |
| --- | --- | --- | --- | --- |
| T2.1 | R3F canvas, `lib/tier.ts` detection, PerformanceMonitor downgrade, disposal, context-loss fallback | T1.3 | 5 | `?tier=` override works; forced context loss shows Lite |
| T2.2 | `scripts/gen-terrain.ts` carved heightmap; Terrain component with height/slope colour shader | T1.1, T2.1 | 8 | Road sits flush on terrain everywhere; no z-fighting |
| T2.3 | Road ribbon mesh, line shader, hairpin parapets | T1.1, T2.1 | 6 | Lines continuous through hairpins; no twisted frames |
| T2.4 | Sky shader, `lib/timeOfDay.ts` keyframes, sun, hemisphere light, fog | T2.1 | 6 | Scrubbing p shows smooth dawn to night; tests for interpolation |
| T2.5 | Pines: Poisson placement, instancing per tier, wind sway | T2.2 | 5 | Tier counts respected; none on the road |
| T2.6 | Poster ridge background layers | T2.4 | 3 | Layers tint with time of day |
| T2.7 | Toon material system with palette ramps | T0.3 | 3 | One material factory used by all meshes |
| T2.8 | Post-processing per tier (outline, grain, grade) | T2.1 | 3 | Off on Low; under 3 ms GPU on High |
| T2.9 | Car controller with placeholder car: wheels, roll, pitch, bob, exhaust | T1.4 | 6 | Car follows road smoothly at any scroll speed |
| T2.10 | Car model in Blender, Draco glTF, headlights; swap into controller | T2.9 | 10 | Under 300 KB, under 15k triangles |
| T2.11 | Camera rig: chase, hairpin swing, stop framing blend | T2.9 | 6 | No clipping into terrain; stop framings match content |
| T2.12 | Asset streaming per stop (Suspense, preload next stop) | T2.1 | 4 | Network shows props loading one stop ahead |

### E3 · Stops

| ID | Task | Depends on | Est (h) | Done when |
| --- | --- | --- | --- | --- |
| T3.0 | Ignition: poster as LCP image, title, two buttons, rev interaction, exhaust | T1.5, T2.9 | 6 | LCP under 2 s; Space/hold revs needle |
| T3.1 | Learner's road: billboard with SlayerConnect, L-plate peel | T1.5 | 4 | Plate peels once per visit |
| T3.2 | Town: buildings, three signboards, interest fact cards, festival dancer | T1.5, T2.12 | 6 | Cards open by click and keyboard |
| T3.3 | Checkpoint: `lib/tokenBucket.ts` (tested), barrier, instanced queue, Honk, 429 sign, fail-open toggle | T1.5 | 10 | Rate and burst behave as the tested model; 429 announced |
| T3.4 | Crossroads: signpost, compass needle spring, signal bars, convoy follow | T1.5 | 8 | Convoy keeps spacing on hairpins |
| T3.5 | Dhaba: props, forecast chart draw, pots resize, tiffins, NGO van path | T1.5, T2.12 | 8 | Sequence completes and reverses cleanly |
| T3.6 | Toll plaza: `lib/tollRace.ts` (tested), booth, race, receipt, 599-dot strip | T1.5 | 8 | Always one charge, one replay; reduced-motion text version |
| T3.7 | Rally: `scripts/fetch-stats.ts` with snapshot, rating ridges, results board, drift | T1.5 | 8 | Ridge matches data; works offline from snapshot |
| T3.8 | Summit: night props, campfire, photo prints, tabla hookup, postcard form | T5.3, T6.6 | 10 | Form sends; tabla playable by keys |

### E4 · Devices and HUD

| ID | Task | Depends on | Est (h) | Done when |
| --- | --- | --- | --- | --- |
| T4.1 | Milestone stones: placement, flip, fact card, collection store, reward | T2.3 | 6 | Collected count persists; reward unlocks at all stones |
| T4.2 | Signboards from `content/signs.yaml` | T2.3 | 3 | Text is real HTML, readable at all tiers |
| T4.3 | Viewfinder capture and film strip (GSAP Flip) | T1.5 | 6 | Strip shows visited stops; click jumps |
| T4.4 | HUD: speedometer, altimeter, trip meter; mobile pill | T1.4 | 6 | Needle follows scroll velocity without jitter |
| T4.5 | Map overlay with fast travel | T4.4 | 5 | Selecting a stop drives there in under 2 s |
| T4.6 | Cursor labels on fine pointers | T1.5 | 2 | Absent on touch devices |

### E5 · Audio

| ID | Task | Depends on | Est (h) | Done when |
| --- | --- | --- | --- | --- |
| T5.1 | Web Audio wrapper, unlock on gesture, persisted toggle, lazy loading | T1.3 | 4 | No audio requests before sound is enabled |
| T5.2 | Ambience crossfade by t, UI bols, engine | T5.1 | 4 | Smooth crossfades, no clicks |
| T5.3 | Tabla instrument: samples, D F J K keys, auto taal | T5.1 | 5 | Latency under 50 ms on desktop |
| T5.4 | Record or source sounds, build sprites, record licences | none | 4 | Licences listed in `/garage` |

### E6 · Pages and content

| ID | Task | Depends on | Est (h) | Done when |
| --- | --- | --- | --- | --- |
| T6.1 | `/stops/[slug]` template and MDX components (route map, framed screenshot, code excerpt) | T0.4 | 8 | One story renders with all 7 parts |
| T6.2 | Write 5 project stories (Vedant writes, Claude edits) | T6.1 | 15 | Reviewed and published |
| T6.3 | `scripts/process-photos.ts` and `/roll` with lightbox | T0.4 | 6 | EXIF stripped; keyboard lightbox |
| T6.4 | `/garage` reading CI artefacts (Lighthouse, bundle, test counts) | T0.8 | 4 | Numbers update on each deploy |
| T6.5 | 404 page, OG images per page | T0.5 | 3 | Share previews correct |
| T6.6 | `/api/contact`: Zod, Turnstile, honeypot, rate limit, Resend; tests | T3.3 | 5 | Spam attempts rejected in tests; real email arrives |

### E7 · Lite and reduced motion

| ID | Task | Depends on | Est (h) | Done when |
| --- | --- | --- | --- | --- |
| T7.1 | `scripts/render-posters.ts`: capture a still per stop from the 3D scene | T3.8 | 4 | 9 posters regenerated by one command |
| T7.2 | Lite drive (panels + same overlays) and reduced-motion path | T7.1 | 6 | Full story works with WebGL disabled |

### E8 · Hardening and launch

| ID | Task | Depends on | Est (h) | Done when |
| --- | --- | --- | --- | --- |
| T8.1 | Accessibility audit: keyboard, screen readers (NVDA, VoiceOver), contrast on 4 palettes | all of E3 | 6 | Zero serious axe issues; manual checklist signed off |
| T8.2 | Performance on reference devices; memory and disposal; budgets | all of E2, E3 | 8 | NFR-P1 to P7 met |
| T8.3 | Cross-browser: iOS Safari scroll and audio, Firefox, Samsung Internet | T8.2 | 4 | E2E green on WebKit and mobile viewport |
| T8.4 | Security headers and CSP with nonces | T6.6 | 3 | securityheaders.com grade A |
| T8.5 | Complete E2E journeys and visual regression | T7.2 | 5 | NFR-M3 and M4 met |
| T8.6 | Launch: domain, analytics, README, screen recording | all | 3 | Live on the custom domain |

### Critical path

T0.1 > T1.1 > T1.4 > T2.1 > T2.2 > T2.9 > T2.11 > stops (E3) > T7.1 > T7.2 > T8.2 > launch. Content (stories, photos, facts, sounds) runs in parallel and must be ready by week 10.

## 9. Working with Claude Code

Put this plan inside the repo so Claude Code reads it every session, then work one task ID at a time on its own branch.

### 9.1 Setting up the folder

Done on 29 Nov 2026: the repo `story/` contains `CLAUDE.md`, `docs/` (this SRS, `TASKS.md`, `CONCEPT.md`,
`CONTENT-SOURCES.md`), `.claude/` (settings, hooks, slash commands, agents) and `.mcp.json` (next-devtools,
playwright, chrome-devtools, context7, vercel). The Next.js app itself is created by task T0.1, scaffolded in a
temporary folder and merged in, because `create-next-app` refuses a non-empty directory.

### 9.2 CLAUDE.md starter

```markdown
# Switchbacks: Vedant Kulkarni's portfolio

A scroll-driven 3D drive up a Himalayan road (9 stops). Spec: docs/SRS.md.
Tasks: docs/TASKS.md (IDs like T2.3). Concept and copy: docs/CONCEPT.md.

## Stack
Next.js 16 App Router, React 19, TypeScript strict, Tailwind v4, pnpm, Node 22.
R3F v9 + drei + @react-three/postprocessing. GSAP + Lenis (Lenis driven by gsap.ticker).
Zustand stores in src/store. Velite + Zod content in content/. Vitest + Playwright.

## Commands
pnpm dev | pnpm build | pnpm test | pnpm test:e2e | pnpm lint | pnpm typecheck
pnpm gen:terrain | pnpm fetch:stats | pnpm photos | pnpm posters

## Rules
- Work on ONE task ID per session. Read its row in docs/TASKS.md first; meet its "Done when".
- Pure logic goes in src/lib with unit tests. Components stay thin.
- The drive store is the single source of truth: scroll writes it; 3D, HUD, overlays, audio only read it.
- All copy lives in content/, never hard-coded in components.
- Every visual element has an HTML equivalent; canvases are aria-hidden.
- Respect tiers (high/medium/low/lite) and prefers-reduced-motion in every feature.
- Dispose three.js geometries, materials and textures on unmount.
- No new dependency without saying why; check bundle budget (150 kB gzip before 3D).
- Never commit secrets; env vars in .env.local (see .env.example).
- Before finishing: pnpm typecheck && pnpm lint && pnpm test pass; update docs/TASKS.md; summarise what changed and how to verify.

## Style
Tokens in src/styles/tokens.css. Toon materials only via src/drive/world/materials.ts.
Names: components PascalCase, hooks useX, lib functions camelCase, files match exports.
```

### 9.3 Workflow per task

1. `git switch -c t2-3-road-mesh`
2. Prompt: *"Do T2.3 from docs/TASKS.md. Plan first, list files you will touch, then implement. Add tests where logic is pure. Stop when 'Done when' is met."*
3. Review the plan before letting it code; for 3D and motion tasks ask for a `?debug` toggle so you can tune values live.
4. Run it locally, look at it on your phone (Vercel preview), then merge. Tick the task in `docs/TASKS.md`.
5. Visual work (look, timing, camera framing) is yours to judge: give Claude Code specific feedback ("camera 2 m higher on hairpins, swing slower") rather than "make it better".

### 9.4 Definition of done (every task)

- Meets its "done when" and the FRs it touches.
- Typecheck, lint, unit and E2E tests green; no new axe violations; budgets intact.
- Works on Lite tier and with reduced motion (or has a stated fallback).
- Deployed to a Vercel preview and checked on a phone.

## 10. Risks and open decisions

The biggest risks are visual quality and phone performance, not code; both are handled by building the ugly-but-complete version first (M2) and tuning on real devices early.

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Procedural world looks "generic 3D" instead of a poster | High | Lock the look early: build one stop to final quality in week 5-6 and compare to a painted reference; lean on fog layers, flat palette and poster ridges |
| Phones drop frames | High | Tiers from day one, test on a 4 GB Android every milestone, Lite fallback is a requirement not an extra |
| 3D scope creep (props, effects) | Medium | Props from CC0 packs first; hand-model only the car; anything not in the FR list goes to a "later" list |
| iOS Safari quirks (scroll, audio unlock, WebGL memory) | Medium | Test on WebKit in CI and on a real iPhone at M2, M3, M4 |
| Content not ready (photos, stories, sounds) | Medium | Content tasks scheduled in parallel; placeholders must be clearly marked and blocked from production by a build check |
| LeetCode API is unofficial and may change | Low | Build-time fetch with committed snapshot fallback |
| Accuracy of BawarchiAI numbers and credit | Medium (reputation) | Confirm with the team; credit teammates by name; mark synthetic data as such |

### Open decisions for Vedant

- [ ] Domain name.
- [ ] Car design direction (hatchback, jeep, vintage?): sketch before T2.10.
- [ ] Whether to commission the car model and the ignition poster or make them yourself.
- [ ] Which 7-12 facts become milestone stones, and your 10-15 signboard lines.
- [ ] Resend and Turnstile accounts (free tiers are enough).
- [ ] Whether CampusEx gets its own stop or stays in the rally stage.
