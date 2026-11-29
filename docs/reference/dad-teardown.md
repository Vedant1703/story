# D.A.D. (d-a-d.gr) — Teardown & Rebuild Spec

Nov 29, 2026 · @Veera Rawat

## 1. Overview

d-a-d.gr is a bilingual (Greek/English) portfolio for Dimitris Karakottas, "Digital Artisan Dude", built as a custom WordPress theme (`dad-portfolio`) with a Vite-bundled front end running GSAP 3.15 and Lenis 1.3. Its whole identity is **Japanese sumi-e ink painting**: grey paper, ink-wash mountains, a samurai character, sakura blossoms, ponds and falling petals. Almost every visual is a hand-painted raster cut out as a transparent WebP, then brought to life with code.

What makes it distinctive is that the motion is *physical and painterly*, not generic "fade-up" reveals:

- **Ink spreads** across images through custom WebGL fragment shaders (fbm-noise reveal fronts with a dark "wet rim", greyscale first, then colour bleeding in).
- **Real physics** on interactive objects: the hero's hanging skill tags are damped springs you can grab, fling and set swinging; the portfolio cards hang on cords the same way.
- **Particle systems** of leaves and petals driven by GSAP tweens (fall, wind drift, 3D flip faked with scaleX).
- **Page transitions** are an ink-wash "veil" shader that spreads from where you clicked, with a swirl of blurred petals, and continues on the next page via sessionStorage.
- **Water**: procedural ripple shaders for the contact lake, the menu overlay and the case-study hero where the title "sinks" into water.

Everything degrades gracefully: a "lite" mode (low memory, slow network, software GPU, or frame drops) swaps WebGL for plain images, and `prefers-reduced-motion` disables nearly all of it.

**How this teardown was done.** I loaded every main page in a real browser, read the DOM, network requests, computed styles and fonts, and read the shipped (minified but readable) JS, CSS, GLSL and worker code. Numbers and constants below come from that code, not from guesses. One limit: my browser ran in the site's lite mode (software GPU), so I read the WebGL effects from their shader source rather than watching them render; see section 13.

## 2. Tech stack

The stack is classic WordPress on the server and a modern ES-module front end with no framework: vanilla JS + GSAP + Lenis + raw WebGL 1.

| Layer | What it uses | Evidence |
| --- | --- | --- |
| CMS | WordPress, custom theme `dad-portfolio` | asset paths `/wp-content/themes/dad-portfolio/dist/`, `/wp-json/dad-site/v1/consent` REST route |
| Multilingual | Greek default at `/`, English at `/en/`; translated slugs (erga = work, deksiotites = skills, epikoinonia = contact, profil) | `hreflang` el / en / x-default; JS chunks named after Greek page templates. Polylang or WPML likely (not confirmed) |
| Build | Vite (ES modules, hashed chunks, `modulepreload`, `new URL(..., import.meta.url)` workers) | file names like `main-CMd5I5oI.js`, `ink-button-Dw0M9vC9.css` |
| Animation | GSAP 3.15.0 with ScrollTrigger, CustomEase, SplitText (now free), quickTo/quickSetter, matchMedia | `window.gsapVersions`, plugin code in the vendor chunk |
| Smooth scroll | Lenis 1.3.26, `lerp: 0.085`, `wheelMultiplier: 0.9`, driven by the GSAP ticker | `window.lenisVersion`, init code |
| Rendering | Raw WebGL 1 (no Three.js): full-screen quad + custom fragment shaders; Canvas 2D; OffscreenCanvas in Web Workers | shader strings in contact, sink, menu, veil chunks |
| Native APIs | Web Animations API, IntersectionObserver, ResizeObserver, createImageBitmap, Speculation Rules (prerender), CSS scroll-driven animations (`view-timeline`) | code + CSS |
| Fonts | Sporting Grotesque 400 (display), Manrope 400/500 (body, Latin + Greek subsets), Noto Sans JP 500 (a tiny subset for the kanji 作品 "works") | `@font-face`, `document.fonts` |
| Images | WebP everywhere, responsive widths (`-w304`, `-w816`, `-s128`...), preloaded hero layers | network log |
| Forms | Custom contact form (`ep-form`), Cloudflare Turnstile, honeypot field `website` | form fields, `challenges.cloudflare.com` |
| Consent / analytics | Own consent banner (`consent.js`), Google Analytics 4 and Microsoft Clarity only after opt-in; consent logged to a REST endpoint | `window.dadConsent` |
| Hosting / edge | Cloudflare (proxy, HTTP/3, zstd), nginx with a page cache; strict CSP with script nonces, HSTS, Permissions-Policy | response headers |
| Design tool | Figma (stated on the site) | copy |

For a rebuild you could keep this stack exactly, or swap WordPress for Astro/Next.js + a headless CMS. The motion layer is framework-agnostic: it only needs DOM nodes with known class names.

## 3. Site map and page inventory

The site has 6 page templates plus 3 legal pages; each template loads its own JS chunk on top of the shared core.

| Page (EN URL) | Template / JS chunk | Signature visual |
| --- | --- | --- |
| Home `/en/` | `main` + `grove` + `contact` | Ink-landscape hero with intro film, samurai, hanging tags; cherry-tree "grove" of project cards; ripple pond; profile tree; moonlit lake |
| Work `/en/portfolio/` | `erga` + `sink` | Pink watercolour sakura tree; project cards hang from it on cords like ema plaques; category filter rail (health, stay, food, tech, shop) |
| Case study `/en/portfolio/<slug>/` (Big Blue, Arximastoras, MGM Dining, Nous Yachting, Orthodontics Voula, Totos Oil) | `work` + `sink` + `page-petals` | Title sitting on a WebGL water plane with reflection; problem / what I did / what changed story; screenshots |
| Profile `/en/profile/` | `profil` + `bamboo` | Zen-garden raked-sand rocks; ikebana box; dark "method" panel; career timeline; toolkit |
| Skills `/en/skills/` | `deksiotites` + `ink-still` | Giant title, pagoda with ink splash, canvas stack (blob, ume, water, ink, brush tips) |
| Skill pages `/en/skills/<slug>/` (4) | `skill` + `ink-still` | Huge headline over an ink still-life (e.g. a brush in water); what/how/works/FAQ |
| Contact `/en/contact/` | `epikoinonia` + `bamboo` | Floating island with tree, paper crane, ink canvases, form with topic radios |
| Terms, Privacy, Cookies | plain | text |

Shared on every page: header (logo SVG, nav with link-roll hover, ink CONTACT button, EL/EN switch), burger + full-screen ink menu on <=760 px, the **contact lake** section, footer, cookie banner, page veil transitions, petal particles.

Greek and English are separate WordPress pages with translated slugs; the HTML `lang` drives a tiny `{el, en}` string helper in JS for aria labels.

## 4. Design system

The palette is a 10-step neutral grey ramp on warm-grey "paper", with sakura pink as the only recurring accent and a red seal colour (shu) used sparingly.

### Colour tokens (exact values from `:root`)

| Token | Value | Use |
| --- | --- | --- |
| `--grey-0` ... `--grey-900` | #ffffff, #f4f4f3, #eaeae8, #dcdcda, #c9c9c7, #a8a8a6, #7c7c7a, #555556, #333334, #1e1e1e, #0b0b0c | Text, lines, buttons (ink = grey-900) |
| `--paper-sky` | #e4e4e2 | Page background, hero sky, fog |
| `--paper-a` / `--paper-b` | gradients #f2f2f1 > #dddddb, #e4e4e2 > #c4c4c2 | Panels |
| `--sakura` / `--sakura-light` | rgb(210 132 156) / rgb(250 214 225) | Text-reveal gradient, petals |
| `--blush`, `--blush-deep`, `--blush-ridge` | #fcebe4, #f6d6cc, #eebeb4 | Profile wash texture |
| `--shu` | #d7263d | Accent (Japanese vermilion) |
| `--night-sky` | #212121 | Menu, footer, contact night lake |
| `--water-top/deep/foot` | rgb(214 218 226) / rgb(186 193 208) / rgb(150 156 171) | Case-study water |
| Pastels | sage #dfe5d2, sky #d7e3e7, peach #f4ddcd, butter #f0e5c3, cream #f3ede2 | Card tints |
| Shadow | `drop-shadow(0 14px 22px rgb(20 20 24/.14)) drop-shadow(0 2px 4px rgb(20 20 24/.08))` | Device mocks, cards |

### Typography

- **Display:** Sporting Grotesque 400 (a free open-source grotesque by Velvetyne), tracking `-0.06em`. A second alias "Sporting Label" reuses the same file with `size-adjust` for small uppercase labels, tracking `0.08em`.
- **Body:** Manrope 400/500, tracking `-0.01em`, self-hosted subsets for latin, latin-ext and greek.
- **Japanese:** Noto Sans JP 500, subset to just the glyphs used (1 kB file).
- Fluid sizes with `clamp()`: hero `clamp(2.25rem,4vw,4.25rem)*.88`, h2 `clamp(2rem,3.9vw,3.5rem)*.88`, h3 `clamp(1.75rem,2.4vw,2.5rem)*.86`, lead `clamp(1.0625rem,1.4vw,1.25rem)`, body 1.0625rem, small .9375rem, label .75rem, tag .6875rem. Page-specific giants: contact h1 `clamp(4rem,8.4vw,10rem)`, profile h1 `clamp(3rem,4.9vw,6rem)`.

### Breakpoints and media queries

600 / 760 / 860 / 1024 / 1280 / 1440 px, plus `max-aspect-ratio: 4/5` (tall phones get a marquee hero word), `(hover:hover) and (pointer:fine)` for all mouse-only effects, `pointer: coarse`, and `prefers-reduced-motion`.

### Easing curves (CustomEase)

| Name | Cubic-bezier | Feel / used for |
| --- | --- | --- |
| `dad` | 0.625, 0.05, 0, 1 | Signature: slow start, long glide. Rules, butterflies, pine slide |
| `reveal` | 0.16, 1, 0.3, 1 | Fast out, soft land (expo-out-ish). Intro, rings, opacity |
| `melt` | 0.3, 0.2, 0.35, 1 | Ink and wash spreads, button wash |
| `veilOut` | 0.25, 0.45, 0.25, 1 | Page veil covering |
| `veilIn` | 0.35, 0.1, 0.25, 1 | Page veil uncovering |

CSS uses `--dur` and `--ease` variables for hover transitions so CSS and JS share one feel.

## 5. Front-end architecture

One shared core chunk (confusingly named `ink-button`, about 200 kB raw, 76 kB gzip) holds GSAP, Lenis and every reusable effect; each page adds a small entry chunk that wires sections together.

### Module map

| Chunk | Size (raw) | Contains |
| --- | --- | --- |
| `ink-button` (core) | 202 kB | GSAP + ScrollTrigger + CustomEase + SplitText, Lenis, Lenis/GSAP bridge, eases, lite-mode detector, page veil shader + petal swirl, link-roll, wave text reveal, section reveal helpers, leaf/petal emitter, mist/pine sway, hero intro timeline, mouse parallax, burger menu + water shader, ink button, async-task queue |
| `main` (home entry) | 16 kB | Hero tag physics, skills ripple + falling petal, profile wash + tree ink, boot order |
| `grove` | 13 kB | Project "passages": trunk ink growth, blossoms, card build, swallow and butterfly flyers, bird perch, 3D-tilt mock |
| `contact` | 19 kB | Reusable **ink-reveal WebGL** (`inkFx`), pond reflection strips, lake water shader |
| `erga`, `work`, `sink`, `profil`, `bamboo`, `deksiotites`, `skill`, `ink-still`, `epikoinonia`, `page-petals`, `gsap-setup` | 1-37 kB each | Page-specific scenes |
| `stroke-worker`, `wash-worker` | 1-2 kB | Off-thread texture generation (brush-edge mask, blush paper wash) |
| `consent.js` | 3 kB | Cookie banner (loaded separately, not part of Vite graph) |

### Boot sequence (home)

1. **Inline head script (before paint):** reads `sessionStorage.dadVeil` and `?intro`. If a page veil is in flight it adds `is-veiled`; if the intro should play it adds `intro-on intro-hold` so CSS hides content and Lenis starts stopped. This prevents any flash of the un-animated page.
2. **Lite detection** (module top level): lite = `?lite=1`, or sessionStorage `dadLite`, or `deviceMemory <= 4` / `hardwareConcurrency <= 4`, or Save-Data / 2G / 3G, or a WebGL renderer matching `swiftshader|llvmpipe|software`. In the software-GPU case it even monkey-patches `getContext('webgl')` to return null so every effect falls back. A runtime watchdog then samples 120 frames for up to 90 s; if more than 25% exceed max(25 ms, 1.5 x the 10th percentile) it switches to lite live and runs registered downgrade callbacks.
3. **Lenis** starts (`lerp .085`), `lenis.on('scroll', ScrollTrigger.update)`, and `gsap.ticker.add(t => lenis.raf(t*1000))` with `lagSmoothing(0)`, so one rAF loop drives everything.
4. **Page veil** finishes uncovering if the user arrived via an internal link (section 7).
5. Section initialisers run: `initWorks`, `heroTags`, `skills`, `profile`, `contact`, link-roll, ink buttons, menu.
6. **Intro gate:** waits for all `.scene img` to `decode()`, fonts, and eager images, capped at 3 s, then 6 extra rAFs, then plays the 4.5 s hero intro. Only once per session (`sessionStorage.dadIntroSeen`).
7. **Heavy WebGL work is queued** (`queueAfterIntro`): each shader is compiled only after the intro, one at a time, using `KHR_parallel_shader_compile` so compilation never janks the intro.

&#91;embedded content: home page boot order · 8 steps\]

The intro owns the main thread first; shader compiles wait in a queue so they never cause jank during it.

### Patterns worth copying

- **Progressive enhancement everywhere.** Each effect inserts its `<canvas>` *next to* a real `<img>`, fades the img out only when the shader is ready, and restores the img on `webglcontextlost`.
- **Work only when visible.** IntersectionObserver / ScrollTrigger `onToggle` add and remove ticker callbacks, so off-screen scenes cost nothing.
- **One clock.** All per-frame code is `gsap.ticker.add`, never separate rAF loops.
- **Prerender-aware.** `document.prerendering` is awaited before starting animations, so Speculation Rules prerenders don't burn the intro.

## 6. Homepage, section by section

The home page is about 14,000 px tall at 1024 px wide and reads as one continuous landscape scroll: misty mountains, a cherry grove, a pond, a blush-washed tree, then night falls over a lake into the footer.

### 6.1 Header and menu

- `header.site-header`: logo (inline SVG mark of the samurai in a square), nav links, black `CONTACT` ink button, `EL / EN` switch. Fades in at the end of the intro.
- Links get **link-roll**: each word is wrapped in a 2-row grid; on hover the first copy slides up and a clone slides in from below. Icons roll diagonally.
- Under 760 px: `button.burger` (two SVG strokes that rotate +/-38 deg into an X) opens `.menu`, a full-screen night panel painted by a **water shader** whose edge sweeps in from the right with a wavy brushed front; three petals ride the front; pointer moves stir little vortices into the water. Focus is trapped, background is `inert`, Escape closes.

### 6.2 Hero `section.hero`

A layered parallax diorama, every layer a `.plane` with a `data-depth` (4 to 46):

| Layer (back to front) | Asset |
| --- | --- |
| Sky plane | CSS gradient `--paper-sky` |
| Far mountains | `scene/far.webp` |
| Giant word "D.A.D" | text in Sporting Grotesque, sits *behind* mid mountains |
| Mid mountains | `scene/mid.webp` |
| Rock | `scene/rock.webp` |
| Pines left / right halves | `scene/near-left-half-v2.webp`, `near-right-half-v2.webp` |
| Back leaves, front leaves | `scene/leaves/0-4.webp`, `amber.webp` (particle containers) |
| Overhanging maple branch | `scene/branch-soft-v2.webp` |
| Samurai character (intro only) | `char/med-closed.webp` + `char/med-open.webp` (eyes closed/open) |
| Mists | `.mist--high`, `.mist--low`, `.mist--hero` (soft gradients) |
| Fog, grain, melt overlays | CSS gradients + SVG `feTurbulence` noise data-URI at 35% opacity |

Foreground content: label "Web designer & WordPress developer", h1 "Websites that bring art and purpose together", lead paragraph, `LET'S TALK` ink button, and `ul.hero__tags`: four paper strips (`works/tag-strip-1..4.webp`) hanging from a branch with vertical text (Custom WordPress, UI/UX design, Website redesign, Technical SEO). A small skip button (`.intro__skip`) fast-forwards the intro.

### 6.3 Work `section.works`

- Chapter header "Work" + intro, then the **pond**: `works/pond-band.webp` ink-wash water band, a sakura branch (`works/twig-1.webp`) whose reflection is a 12-strip sliced copy of the text "作品" wobbling, buds that drop petals into the water and make rings (`ripple-1..3.webp`).
- `.grove`: three `article.passage` rows alternating right/left. Each has a huge horizontal **trunk** painting (`trunk-wide-a/b/c.webp`, 2080 px) with blossoms (`blossom-bud/half/open`), sprigs, moss, and a bird on a perch (`perch-1/2`, `perch-twig`). Next to it a `.work-card`: four ruled lines that draw themselves, a laptop mock (`projects/*-mock.webp`, split into back/mid/front layers for a 3D tilt), category + title + description + tags, and a `THE PROJECT'S STORY` link.
- "ALL WORK" ink button.

### 6.4 Skills `section.skills`

Sticky left column (`.skills__lead`: title, intro, a small **ripple** water disc with steps Meeting / Figma / WordPress) and a right list of four skills, each with a rule line that draws from 0 to full width and a "More about..." link.

### 6.5 Profile `section.profile`

A blush paper panel (wash texture generated in a worker) with a big painted tree (`profile/tree.webp`, 1344 x 1800), a tiny meditating figure (`profile/med-far-closed/open.webp`), petals, and text: eyebrow "D.A.D. stands for Digital Artisan Dude", h2 "An artist in the digital world", bio, figures **10 years / 100+ projects**, clients line, `MY PROFILE` button.

### 6.6 Contact `section.contact` (on every page)

Night scene: `contact/bleed-d.webp` (ink cloud bleeding down from the light page above), `contact/lake-d.webp` / `lake-m.webp` plate with moon, glow pulse, a sakura twig (`contact/twig.webp`) that sways and is reflected in procedurally rippling water (`contact/water-*.webp` + `refl-*.webp` textures). Text: "It starts with a conversation" + `LET'S TALK`.

### 6.7 Footer

Dark: logo, "D.A.D. · Digital Artisan Dude", email, social icons (Instagram, TikTok, GitHub, LinkedIn), Pages and Skills columns, legal row with "Cookie settings" and "Designed & Developed by D.A.D.".

## 7. Motion catalogue (and how to rebuild each)

There are about 20 distinct motion systems; the code below is my simplified re-implementation of each, using the site's real constants.

### 7.1 Foundation: Lenis driven by the GSAP ticker

```js
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CustomEase } from 'gsap/CustomEase';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
gsap.registerPlugin(ScrollTrigger, CustomEase, SplitText);
CustomEase.create('dad', '0.625,0.05,0,1');
CustomEase.create('reveal', '0.16,1,0.3,1');
CustomEase.create('melt', '0.3,0.2,0.35,1');
gsap.config({ force3D: true });

export const lenis = matchMedia('(prefers-reduced-motion: reduce)').matches
  ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
if (lenis) {
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  if (document.documentElement.classList.contains('intro-on')) lenis.stop();
}
```

### 7.2 Hero intro film (about 4.5 s, once per session)

A single paused GSAP timeline with named beats: `scene 0`, `char .25`, `lastLeaf 1.1`, `gust 1.5`, `eyesOpen 2.95`, `descend 3.4`. Default ease `reveal`.

1. **0.0 s** Sky scales 1.1 to 1 and fades in over 2.4 s. Mountain planes rise from `yPercent: 4` with 0.1 s stagger (1.8 s). The branch slides in from (60, -40). Mists fade in. Each plane also shrinks from `scale: 1 + depth*0.0016` to 1 over 3.4 s (Web Animations API, `cubic-bezier(.33,1,.68,1)`) for a slow dolly-out.
2. **0.25 s** The samurai (eyes closed) fades up from `y: 18`, then "breathes" (`scale 1.012`, 2.6 s yoyo).
3. **0.0-1.5 s** Leaf emitters run dense (back: max 9, every 0.3-0.8 s). **1.1 s** One amber maple leaf drifts down and lands on his shoulder.
4. **1.5 s Gust:** 5 + 2 leaves blow in from the right edge (`expo.out`), the branch skews to -3 deg then springs back with `elastic.out(1,0.4)`, and pines skew 1.8 deg and wobble back with a precomputed `elastic.out(1,0.45)` keyframe track.
5. **2.95 s** Eyes open: crossfade to the eyes-open image in 0.3 s.
6. **3.4 s Descend:** the samurai and leaf rise out (`y: -40`), Lenis unlocks, scroll parallax is attached, the hero mist rolls in, the giant "D.A.D" word rises from 45% of its height, the header fades in (+0.6 s), the title wave-reveals (+0.55 s), lead follows (+0.35 s), and label/button/tags un-blur from `blur(10px), y: 28` with 0.05 s stagger.
7. After completion the character node is removed and the idle loops start.

**Skip:** the skip button calls `tl.tweenTo('descend', {duration: .35})` and speeds the WAAPI animations with `updatePlaybackRate()` so they catch up.

### 7.3 Hero idle and scroll

- **Mouse parallax** (fine pointers only): `gsap.quickTo(el, 'x'|'y', {duration: 1.4, ease: 'power3.out'})` per layer; target `x = -(mx-.5)*depth*1.5`, `y = -(my-.5)*depth*0.9`.
- **Wind:** mists drift `xPercent +/-6` (9 s+) and breathe `scaleY 1.25`; the branch rotation is `1.2 - 3.4*hann(t, 3.8 s)` set each tick with `quickSetter`; pines skewX gently on their own periods.
- **Scroll (scrub):** each plane `yPercent: 18*(1-depth/60)`, the word `yPercent: 22, scale: .94`; over the first 520 px fog and "melt" gradients grow `scaleY 0>1` (scrub 1.2) and grain fades, so the hero dissolves into the paper below.
- **Tall phones** (aspect <= 4/5): the hero word becomes an infinite marquee (`xPercent 0 > -50`, 38 s linear).
- All of this pauses via IntersectionObserver when the hero leaves view.

### 7.4 Hanging tags: damped-spring physics

Each tag is a pendulum with angle `a`, velocity `v`, natural frequency `omega = 2pi/(1.8*sqrt(h/w/3.8))`, damping `zeta` from \[.42,.5,.38,.46\]. Every frame:

```js
const target = Math.sin((t + s.phase) / 3.6 * 2*Math.PI) * 1.1 + s.wind; // idle sway +/-1.1deg
let acc = s.omega**2 * (target - s.a) - 2 * s.zeta * s.omega * s.v;
if (held) acc += k * Math.sin(angleToPointer - s.a);   // stiff spring to cursor
if (Math.abs(s.a) > 40) acc -= Math.sign(s.a) * (Math.abs(s.a)-40) * 4000; // soft wall
s.v += acc * dt; s.a += s.v * dt; s.wind *= Math.exp(-dt / 0.7);
el.style.transform = `rotate(${s.a}deg)`;
```

- **Brushing past** with the mouse within 56 px adds an impulse proportional to pointer velocity (stronger lower on the tag).
- **Grab and fling:** pointerdown captures the pointer; release clamps velocity to +/-420 deg/s and reduces damping for 1.4 s so it swings freely.
- **Neighbours react:** each impulse is queued to tags 1 and 2 positions away with 30% / 10% strength after 0.14 s / 0.3 s delays, so the row ripples.
- Reduced motion: tags get fixed tilts \[-.8,.6,-.4,.9\] deg. The portfolio page's hanging cards use the same engine (`swing 2.6 s`, fling cap 160).

### 7.5 Leaf and petal emitter (reused about 10 times)

```js
function emitter(box, {max=10, sizes=[12,40], wind=[-240,-80], every=[.5,1.4], sprites}) {
  let on = false, timer;
  const spawn = () => {
    const w = gsap.utils.random(...sizes), img = new Image(); img.src = gsap.utils.random(sprites);
    img.className = 'leaf'; img.style.width = w + 'px'; box.append(img);
    const T = gsap.utils.random(8, 14) * (w > sizes[1]*.75 ? .65 : 1); // big = nearer = faster
    const s = { x: gsap.utils.random(.05, 1.1) * box.clientWidth, y: -60, r: gsap.utils.random(360), sx: 1, xp: 0 };
    const tw = [
      gsap.to(s, { y: box.clientHeight + 80, duration: T, ease: 'none', onComplete: kill }),
      gsap.to(s, { x: `+=${gsap.utils.random(...wind)}`, duration: T, ease: 'sine.inOut' }),
      gsap.to(s, { r: `+=${gsap.utils.random(-320, 320)}`, duration: T, ease: 'none' }),
      gsap.fromTo(s, { sx: 1 }, { sx: -1, duration: gsap.utils.random(.9, 1.8), yoyo: true, repeat: -1, ease: 'sine.inOut' }), // fake 3D flip
      gsap.to(s, { xp: gsap.utils.random(-140, 140), duration: gsap.utils.random(1.2, 2.2), yoyo: true, repeat: -1, ease: 'sine.inOut' }) // flutter
    ];
    const draw = () => img.style.transform = `translate(${s.xp}%,0) translate3d(${s.x}px,${s.y}px,0) rotate(${s.r}deg) scale(${s.sx},1)`;
    gsap.ticker.add(draw);
    function kill() { tw.forEach(t => t.kill()); gsap.ticker.remove(draw); img.remove(); }
  };
  const loop = () => { if (!on) return; if (box.childElementCount < max && !document.hidden) spawn(); timer = gsap.delayedCall(gsap.utils.random(...every), loop); };
  return { start() { if (!on) { on = true; loop(); } }, stop() { on = false; timer?.kill(); } };
}
```

The site also supports `seed` (pre-advance n leaves to random progress so the scene starts full) and `gust(n)` (leaves enter from the right with `expo.out`). Lite mode caps `max` to a third.

### 7.6 Headline "wave" reveal (sakura ink sweeping through text)

SplitText splits each heading into lines (`.wv-l`). Each line's text is painted with a wide gradient clipped to the glyphs, and a CSS variable slides it:

```css
.wv-on {
  background: linear-gradient(in oklch 100deg, var(--wv-ink) 0 29%, var(--sakura) 37%,
              var(--sakura-light) 43%, transparent 51%) no-repeat;
  background-size: 350% 100%;
  background-position-x: calc((100 - var(--wv)) * 1%);
  -webkit-background-clip: text; background-clip: text;
  color: transparent; -webkit-text-fill-color: transparent;
}
```

JS tweens a progress `p` 0>1; line i gets `local = clamp((p*D - i*0.1)/1.2)`, eased `power1.inOut`, then sets `--wv: 28.6 + 71.4*local` and `translateY((1-local)*0.14em)`. Visually: text is invisible, a pink edge sweeps left to right and leaves solid ink behind, line by line (0.1 s stagger, 1.2 s each). At the end the class is removed so the text is normal, selectable text. Pairs of words are wrapped in `.nobr` first so lines never break after one word. Section reveals use ScrollTrigger `start: 'top 82%'`, play forward on enter and reverse at 2x speed on leave-back.

### 7.7 Link roll hover (pure CSS)

Each word becomes `<span class=link-roll><span>Word</span><span aria-hidden>Word</span></span>` (a 1-cell grid, `overflow: clip`). On hover the first copy goes to `translateY(calc(-100% - .45em))` and the clone from `calc(100% + .45em)` to 0. Word-by-word wrapping lets multi-line links roll correctly, and a JS check adds a `--line-drop` offset for the underline.

### 7.8 Ink button

`.ink-btn` contains its face and an absolutely positioned **wash** copy (black bg, white text). The wash is masked with a generated PNG: solid in the middle with ragged, dry-brush edges on both sides (built in `stroke-worker` with value noise, see section 8). Hover animates `mask-position` across the button from the side the pointer entered (0 > 0.5 in 1.1 s `melt`), so ink "paints" in; leave continues it out the other side (0.5 > 1). Labels and arrow icons roll like 7.7. Touch uses a 0.4 s duration.

### 7.9 Page transitions: the ink veil

1. On `pointerdown` on any same-origin link (no modifiers, no `target`, no `data-no-veil`), a veil canvas and petal swirl are **pre-built** so the click is instant.
2. On click: `preventDefault`, Lenis stops, and a full-screen WebGL shader covers the page with paper colour in 1.0 s (`veilOut`). The front is a circle from the click point, distorted by fbm noise, with a thin dark ink line and a soft grey wash ahead of it. Up to 9 petals (far + mid planes) swirl along a curved path from the click.
3. On complete: `sessionStorage.dadVeil = {x, y, t, time}`, then `location.assign(href)`. A 5 s safety timer uncovers if navigation stalls; `pageshow` with `persisted` (bfcache back) also uncovers.
4. The next page's inline head script sees a fresh `dadVeil` (< 10 s) and starts covered. Once images decode (max 2.5 s) the veil "creeps" 20% back, then uncovers in 1.5 s (`veilIn`) from the same point with up to 52 petals (count scales with screen area) including 8 large blurred near-plane petals (`veil/petal-*-blur.webp`). Content entrance animations are cued when the front passes 35%.
5. **Speculation Rules** prerender same-origin links with `eagerness: 'moderate'` (hover), with a `<link rel=prefetch>` fallback, so the next page is usually ready when the veil closes.
6. Lite or no WebGL: a flat opacity fade (0.3 s out, 0.45 s in).

Petal paths are precomputed into keyframes and played with `element.animate()` ("compositor: true") so they stay smooth even while the new page's main thread is busy.

### 7.10 Work grove (scroll-scheduled scenes)

Each passage is a paused timeline that **plays forward** when scroll passes `top + 0.5*vh` (0.7 for the first) and **reverses at 2x** when you scroll back, with a 3% dead band to avoid flicker. Inside, on one timeline:

- **Trunk ink growth:** a WebGL ink front spreads along the branch from the trunk side (`dir [-1,0]` or `[1,0]`), while a CSS mask `--grow` and a per-ornament `--gate` reveal blossoms, moss and the bird in order of distance along the branch.
- **Blossoms:** scale .7 > 1 and crossfade bud > half > open images.
- **Sprigs:** `scale .4>1` and `--unfold 0>1`.
- **Card:** top/middle/bottom rules `scaleX 0>1` from the trunk side, left/right rules `scaleY`, paper background fades in, then the laptop mock **inks in** (greyscale front, then colour), then category/title/description reveal and the CTA fades in.
- **Trunk drift:** CSS scroll-driven animation `view-timeline: --passage` with `translate: 0 12svh > 0 -12svh` (GSAP scrub fallback when unsupported).
- **Life:** moss and sprigs sway (rotation +/-2-4 deg, 2.8-4.6 s), the bird hops and flips every 2.5-5.5 s, petals drift through `.passage__air`, a 3-frame **swallow** flies across (frames swapped every 85 ms) on even rows, and a **butterfly** (separate wing images flapping `scaleX .22` every 0.15 s) wanders and sometimes lands on a fully open blossom, slowing its flaps.
- **Mock tilt:** on hover, `--mx/--my` (-1..1) follow the pointer with frame-rate-independent lerp 0.075; CSS uses them to offset the back/mid/front mock layers for a parallax 3D effect.

### 7.11 Pond, skills ripple, profile, contact

- **Pond reflection:** the kanji text is duplicated into 12 horizontal strips with `clip-path: inset()`, each shifted by `sin(t*1.3 + i*.9) + .5*sin(t*.7 - i*1.7)` px, amplitude growing toward the bottom: a cheap water-reflection wobble with no WebGL. Every few seconds a petal falls from a bud, squashes on contact and spawns a ring (3 ring images crossfading while the ring scales `0.3x0.18 > 1.15x0.7`); the impact briefly increases the wobble.
- **Skills ripple:** a petal falls with scroll (scrubbed by position, with a damped follow `1-exp(-dt/.32)`), spirals, flips (`scaleX = cos`) and settles on the water disc; a mirrored copy fades in below as its reflection, then 3 rings light up one by one (1.2 s apart) and the steps Meeting / Figma / WordPress highlight in sync.
- **Profile:** the blush wash reveals with scroll (scrub, eased through a speed-limited follower); when the tree enters at 60%, it inks in greyscale over 2.4 s then colour floods in 1.2 s later; the tiny figure appears once colour passes a threshold, breathes (`scale 1.01`), and opens its eyes once for 2.6 s; the tree canopy then sways inside the shader (`uSway`, pivot at the trunk base) and petals fall.
- **Contact lake:** a full-screen water shader distorts the lake texture with perspective waves and mirrors the twig into it; the twig itself inks in, then sways `-2.6 deg` (3.6 s yoyo) and the reflection follows its rotation; a moon glow pulses opacity .45 > .75 (4 s).

### 7.12 Reduced motion

With `prefers-reduced-motion: reduce`: no Lenis, no intro, no veil, no particles, no shaders; text appears plainly, blossoms show open, tags hold static tilts. Build this switch from day one.

## 8. WebGL shaders and workers

Every shader on the site is the same recipe: one full-screen quad (4 vertices, `TRIANGLE_STRIP`), one fragment shader, value-noise + fbm, and uniforms tweened by GSAP. No Three.js is needed.

### 8.1 The ink-reveal shader (`inkFx`, the workhorse)

Used on the trunk paintings, laptop mocks, profile tree, pond and contact twigs. It takes an image texture and two progress values: `uProg` (ink coverage) and `uColor` (colour flood).

```glsl
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex; uniform vec2 uRes, uImg, uOrigin, uDir;
uniform float uProg, uColor, uSeed, uNoise, uRim, uReach;
// hash, noise, 5-octave fbm (lacunarity 2.03) omitted for brevity
void main() {
  float ra = uRes.x/uRes.y; vec2 uv = vUv;               // + object-fit: contain math
  vec4 img = texture2D(uTex, uv);
  vec2 q = vec2(vUv.x*ra, vUv.y), o = vec2(uOrigin.x*ra, uOrigin.y);
  float d = dot(uDir,uDir) > 0.0                           // linear sweep or radial spread
    ? dot(q-o, uDir) / dot(vec2(ra,1.0), abs(uDir))
    : distance(q, o) / (length(vec2(ra,1.0))*uReach);
  float n   = fbm(q*2.6 + uSeed) - 0.5;                    // big ragged front
  float fib = fbm(q*14.0 + uSeed*3.1) - 0.5;               // paper-fibre detail
  float field = d + n*uNoise + fib*0.06;
  float t  = mix(-0.25, 1.25, uProg);
  float m  = smoothstep(t, t-0.035, field);                // coverage mask
  float rim = smoothstep(t-0.16, t-0.01, field) * m;       // wet dark edge
  float tc = mix(-0.35, 1.25, uColor);
  float c  = uColor >= 1.0 ? 1.0 : smoothstep(tc, tc-0.12, field);
  vec3 ink = vec3(dot(img.rgb, vec3(.299,.587,.114))) * vec3(.98,.98,.97);
  vec3 col = mix(ink, img.rgb, c);                         // grey first, colour later
  col = mix(col, vec3(.043,.043,.047)*img.a, rim*uRim);
  gl_FragColor = vec4(col, img.a) * m;                     // premultiplied alpha
}
```

Extras on the same shader: `uSway/uTime/uPivot` bend the canopy around a pivot with a lag that grows with distance (wind through a tree), `uOut/uOutDir` wipe it away again, `uLift` lightens the greyscale stage. Typical params: `noise .3-.42`, `rim .32-.78`, dpr capped at 1.5.

Engineering details worth copying:

- Images are decoded off-thread with `createImageBitmap(blob, {premultiplyAlpha:'premultiply', resizeWidth})` at display size x min(dpr, 1.5).
- Textures over 1.2 MP are uploaded in horizontal stripes with `texSubImage2D`, one stripe per frame, to avoid a long main-thread stall.
- `KHR_parallel_shader_compile` is polled each frame before first use.
- After the reveal finishes, some effects call `WEBGL_lose_context` and remove the canvas, putting the plain `<img>` back: zero ongoing GPU cost.
- Browsers allow about 16 live WebGL contexts, so contexts are created lazily and released.

### 8.2 Page veil shader

Computes `d = distance(pixel, clickPoint) / farthestCorner`, warps it with drifting fbm (`uWarp .26`), and builds three layers from the signed distance `e` to the front: paper fill `smoothstep(0, uSoft, e)`, a thin dark line (Gaussian around the edge, `uLine/uLineW`) and a grey wash ahead of the front. "Out" and "in" use different looks (out: soft .14, line .2; in: soft .26, line .06).

### 8.3 Water shaders

- **Contact lake:** perspective trick `z = 1/(y+0.06)`; horizontal offset `w = .6 sin(z*2.2 - t*1.1 + ...) + .4 sin(z*5.3 - t*1.7 + x*14)` scaled from `uFar .0015` to `uNear .011` toward the viewer. The twig's reflection is sampled from a second texture, mirrored at `--mirror`, and rotated by the live twig angle; it can also ink in.
- **Menu:** a sweeping front `edge = W + ahead - prog*(W+B+ahead) + B*(y/H)^.85` plus noise; inside it, "water" is drawn as contour bands of distance to three swirl centres, each band with random power/tone so it looks like suminagashi (Japanese ink marbling). Pointer moves add up to 6 vortex "touches" that rotate the domain and decay over 2.6 s.
- **Case study ("sink"):** dry-brush horizontal water lines generated per depth row (`lines()` with fbm pressure and dry-brush breaks), expanding rings and a wake uniform, so the hero title appears to sit in a lake.

### 8.4 Workers

- `stroke-worker`: builds the ink-button mask. For each row it picks a ragged edge position from 1D value noise (two octaves), smoothsteps alpha across it, adds per-pixel jitter for dry-brush grain, renders on `OffscreenCanvas`, returns a PNG blob URL. Fallback: the same function on the main thread to a data URL.
- `wash-worker`: builds the blush paper panel. A rounded-rect SDF around the text box, domain-warped with 2D value noise, then layered "veil", "rim" (darker ridge colour at the bleed edge), "mist" and grain, coloured between `--blush`, `--blush-deep` and `--blush-ridge` read from CSS. Returns raw RGBA via a transferable buffer.

You can port these directly; they are about 40 lines each.

## 9. Inner pages

Each inner page is its own illustrated scene, but all reuse the core: header, wave text, ink buttons, petals, veil, and the contact lake at the bottom.

### Work / portfolio (`main.erga`)

- **Hero:** huge "Work" over a misty lake-and-pine landscape (`.erga-scene__back`), with the intro lines under it.
- **Sakura tree:** a large pink watercolour canopy (`.erga-scene__tree`) that, as you scroll, becomes the ceiling the project cards hang from. Cards (`.erga-scene__link`) are tall rounded phone-shaped frames showing a mobile screenshot, project name and kind. They hang on **cords with knots** (cord lengths per column, e.g. crown 150/80/120 px) and swing with the same spring physics as the hero tags; desktop lets you grab and fling them.
- **Ground:** stepping stones, a stream, a stone lantern, a samurai figure under the tree; mist rows between card rows (`.erga-row__mist`); a lower sakura branch frames the foot.
- **Filter rail:** a vertical pill on the right with icons for All, Health, Stay, Food, Tech, Shop. Hover shows a tooltip tag that unrolls with `clip-path`. Clicking re-paginates (3 per row, 9 per page; 2 per row on tablet, 1 on phone) with an ink transition. Rail is hidden until the first cards appear and moves away near the footer.
- 6 projects: Arximastoras, Big Blue, MGM Dining, Nous Yachting, Orthodontics Voula, Totos Oil.

### Case study (`main.case`)

1. `case-hero.water-scene`: category, subtitle, giant title ("Big Blue") whose lower half sits in a WebGL lake and reflects.
2. `case-surface`: wide device screenshot + facts list (Role, Tools, Year).
3. `case-story`: three parts, each a heading + body: **The problem**, **What I did**, **What changed**, interleaved with `case-media` figures (before shot, a pair, contact form).
4. `case-next`: next project, again on water.

### Profile (`main.cv-main`)

Hero with an ink rock garden (raked-sand rings + three ink stones), "Why Digital Artisan Dude" with an ikebana still-life box (red sun, branch, black vase), a dark rounded **Method** panel with bamboo (`bamboo` chunk) and three steps, a **Career** timeline (`cv-row` year + entry; big translucent year numerals `--fs-year: 13vw`), and a **Kit** section of tools with small art.

### Skills (`main` with `.ht-page`)

Giant "Skills" title, a row of the four skill links (rolling links), email, a pagoda on an ink cliff with a plum (ume) branch. The stage stacks several canvases (`ht-blob`, `ht-ume`, `ht-ink`, `ht-tip`) for ink blobs, the plum branch, ink spread and brush tips, then "The route" steps: Meeting, Prototype in Figma, Build in WordPress.

### Skill detail (`main.sk-main`, 4 pages)

Breadcrumb, an enormous two-line headline ("Custom WordPress") overlapping an ink still-life drawn on `canvas.sk-tool` (e.g. a brush standing in water with ink bleeding), then What / How / Works (related projects list with a floating preview `sk-float`) / FAQ (`<details>` accordion, also emitted as FAQPage JSON-LD).

### Contact (`main.ep-main`)

Giant "Contact" + a hanging paper **crane** (`ep-crane`) and a big arrow; a floating rock island with a bonsai pine and lantern drawn by ink canvases (`ep-ink`, `ep-ink-tip`); "The most direct way" rows (email etc.); a form with name, topic (3 radios), message, email, hidden honeypot `website`, Cloudflare Turnstile, and an `ep-done` thank-you state; `ep-dusk` gradient into the night lake.

## 10. Assets and art production

The art is the hardest part to replicate: roughly 120 bespoke transparent WebP paintings in one consistent sumi-e style, plus a few procedural textures. In my session the home page transferred roughly 4-5 MB of images after a full scroll (small widths load first, then larger ones replace them); the largest single file is the profile tree at 838 kB.

### Inventory (home page, from the network log)

| Folder | Files | Notes |
| --- | --- | --- |
| `scene/` | far, mid, rock, near-left-half-v2, near-right-half-v2, branch-soft-v2, leaves/0-4 + amber | Hero parallax layers; mountains are wide transparent strips |
| `char/` | med-closed, med-open (1286 x 1404) | Samurai, two frames for the blink |
| `works/` | tag-strip-1..4, trunk-wide-a/b/c (2080 px), blossom-bud/half/open, cluster-1/2, moss-1..3, perch-1/2, perch-twig, twig-1, pond-band, ripple-1..3, petal-1..5, swallow-1..3, butterfly-N wing-l/wing-r/body | Grove ornaments are separate sprites so they can be animated and gated |
| `projects/` | \<name>-mock, -mock-back, -mock-mid, -mock-front | Laptop mocks split into depth layers for tilt |
| `profile/` | tree, med-far-closed/open |  |
| `contact/` | bleed-d/m, lake-d/m, twig, water-d/m, refl-d/m | Desktop and mobile crops |
| `veil/` | petal-1..5-blur | Pre-blurred for depth of field (blur is baked, not CSS) |
| `erga/scene/` | branch and portfolio landscape |  |
| `ui/` | shadow-card@3x.png | 9-slice border-image shadow |
| `fonts/` | sporting-grotesque-400, manrope latin/latin-ext/greek 400/500, noto-sans-jp-500-works | woff2, self-hosted |

### Responsive image pipeline

Every image exists in several widths with suffixes (`-w32`...`-w2080`, `-s80/-s128` for leaves), served via `srcset/sizes` in HTML and a JS helper that picks the smallest variant >= display width x min(dpr, cap). Critical hero layers are `<link rel=preload as=image>`. Build this with a Vite image plugin (e.g. `vite-imagetools` or `sharp` script) emitting WebP (or AVIF) at fixed widths.

### How to produce the art

1. **Define the style** with a moodboard: Japanese sumi-e, grey wash, minimal sakura pink, lots of paper. Keep one light direction and one paper tone (#e4e4e2).
2. **Paint or generate per layer**, never as a flat scene. Each parallax plane, ornament and character pose is its own file on transparency. Options: hand-painted in Procreate/Photoshop with ink brushes (Kyle Webster brushes), or AI image generation followed by heavy cleanup and consistent colour grading. Keep a licensed, consistent source.
3. **Cut out** with soft edges (no hard halos on grey paper), export at 2x the largest display size.
4. **Grade** everything to the grey ramp; only blossoms, petals and the profile blush carry colour.
5. **Separate states** where motion needs them: eyes open/closed, bud/half/open blossom, swallow wing frames, butterfly wings, ring stages, blurred petals.
6. **Characters and logo:** the samurai mascot also appears as the monochrome logo mark, so draw it so it reduces to a simple stamp.

Procedural (no files): film grain (SVG feTurbulence), fog/melt gradients, ink button masks, blush wash, all water.

## 11. Performance, accessibility, SEO, privacy, security

The site pairs very heavy visuals with unusually careful engineering; these practices are what keep it usable and should be copied as requirements, not extras.

### Performance

- Lite mode (memory, CPU cores, Save-Data, 2G/3G, software GPU, live frame-drop watchdog) with `?lite=1/0` override for testing.
- Shaders compiled after the intro, one per idle slot, with parallel compile; textures uploaded in stripes; contexts released after one-shot reveals.
- Ticker callbacks only while visible; `document.hidden` stops spawning particles.
- DPR caps: 1.5 for ink, 1.25 for menu, 0.75 in lite for water.
- WAAPI for animations that must survive main-thread work (petals during navigation, pine wobble).
- CSS scroll-driven animation where supported (trunk drift) instead of JS.
- Preload hero layers and fonts; Speculation Rules prerender; one shared vendor chunk cached across pages; `font-display: swap` with tight unicode-range subsets.

### Accessibility

- `prefers-reduced-motion` honoured everywhere (Lenis off too).
- Decorative canvases and particles are `aria-hidden`; duplicate text in link-roll/ink-button clones is `aria-hidden`; SplitText runs with `aria: 'none'` but the original text stays real DOM text.
- Menu: `aria-expanded`, localised `aria-label`, focus trap, Escape to close, `inert` background, focus returns to the burger.
- Mouse-only effects gated by `(hover: hover) and (pointer: fine)`; ink button responds to `:focus-visible`.
- Watch out: the wave reveal sets text to `color: transparent` until animated. If JS fails mid-way, text can stay invisible. Add a no-JS / timeout fallback.

### SEO

- Server-rendered WordPress HTML: all copy is in the DOM before JS.
- Descriptive titles ("Accommodation website on Tinos: Big Blue | D.A.D."), meta descriptions, Open Graph 1200 x 630, canonical, `hreflang` el / en / x-default, translated slugs.
- JSON-LD graph: WebPage, WebSite, Person (with alumniOf CollegeOrUniversity), BreadcrumbList, CreativeWork, FAQPage on skill pages. Likely produced by an SEO plugin (Yoast/Rank Math) plus custom additions (not confirmed).

### Privacy

- Own consent banner with two optional categories (Statistics = GA4, Behaviour = Microsoft Clarity), equal "Accept all" / "Reject all" buttons, Global Privacy Control notice, 365-day storage, choices logged to `/wp-json/dad-site/v1/consent`; nothing loads before opt-in. GDPR-friendly for a Greek/EU site.
- `tdm-reservation: 1` header and meta (opts out of text-and-data mining under EU rules).

### Security

- Strict CSP with per-request script nonce and `'strict-dynamic'`, `object-src 'none'`, `form-action 'self'`, `frame-ancestors 'self'`, `worker-src 'self' blob:` (needed for the workers).
- HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` disabling camera/mic/geo/payment/USB.
- Cloudflare in front, Turnstile + honeypot on the form.

## 12. Rebuild plan

A solo senior developer with finished art could rebuild this in about 8-12 weeks; the art itself is a separate 4-8 week effort and the real bottleneck.

### Recommended stack

- **Same as original:** WordPress + custom classic theme (PHP templates, ACF for project fields), Vite for assets, GSAP + Lenis, raw WebGL. Best if the owner wants to edit content in WordPress.
- **Modern alternative:** Astro (static, zero-JS by default, islands) + a headless CMS (Sanity / Storyblok / WordPress REST) for projects, with the identical motion layer as plain TS modules. Astro's View Transitions should **not** replace the veil; keep full page loads + Speculation Rules as the original does, since every page boots its own scene.

### Folder structure

```text
theme/ (or src/)
  templates/        home, work, case, profile, skills, skill, contact, legal
  partials/         header, menu, contact-lake, footer, consent
  assets/
    js/
      core/         lenis.ts, eases.ts, lite.ts, ticker-utils.ts, queue.ts
      fx/           ink-fx.ts (8.1), veil.ts (7.9), water-lake.ts, water-menu.ts,
                    water-sink.ts, emitter.ts (7.5), wave-text.ts (7.6),
                    link-roll.ts, ink-button.ts, spring-hang.ts (7.4)
      workers/      stroke-worker.ts, wash-worker.ts
      pages/        home.ts, work.ts, case.ts, profile.ts, skills.ts, skill.ts, contact.ts
      sections/     hero-intro.ts, grove.ts, pond.ts, ripple.ts, profile-tree.ts
    css/            tokens.css, type.css, layout.css, components/*, pages/*
    img/            scene/, char/, works/, projects/, profile/, contact/, veil/ (source PNGs)
    fonts/
  vite.config.ts    multi-entry (one per page), image width variants
```

### Phases

1. **Foundations (1 week):** tokens, fonts, grid, header/footer, templates with real copy, i18n routing. Lenis + GSAP setup, lite detector, reduced-motion switch.
2. **Core components (1-2 weeks):** link-roll, ink button + stroke worker, wave text reveal, section reveal helper, leaf/petal emitter, burger menu (start with a flat fade, add the water shader later).
3. **Hero (1-2 weeks):** layered scene with depth parallax, idle wind, scroll dissolve, then the intro timeline and skip; hanging tags physics.
4. **inkFx shader (1 week):** build once, test on one image with a GUI (lil-gui) for `prog/color/noise/rim`; add stripe upload, context loss fallback, lazy compile queue.
5. **Home sections (2 weeks):** grove passages (scroll-scheduled timelines, gates, blossoms, flyers, mock tilt), pond, skills ripple, profile wash + tree, contact lake.
6. **Page veil + prerender (0.5-1 week).**
7. **Inner pages (2-3 weeks):** portfolio tree with hanging cards + filter + pagination, case-study template + sink water, profile, skills, skill detail, contact form with Turnstile.
8. **Hardening (1 week):** Lighthouse/WebPageTest on a mid Android, frame-drop tuning, image sizes, CSP with nonces, consent + analytics, JSON-LD, accessibility audit (keyboard, screen reader, reduced motion), cross-browser (Safari WebGL and `mask` quirks).

### Tools for building and tuning

- lil-gui or Tweakpane to tune shader uniforms and timings live.
- GSDevTools (GSAP) to scrub the intro timeline.
- Spector.js to inspect WebGL draws; Chrome Performance panel for jank.
- `?lite=1` / `?intro` query switches like the original for QA.

## 13. Caveats and open questions

- **WebGL effects were read, not watched.** My browser triggered the site's lite mode (software GPU), so ink reveals, the veil shader and water ran as their image/fade fallbacks. Their behaviour above is from the shipped GLSL and JS; record a screen capture on a real GPU before building.
- **Page-specific chunks** (`erga`, `profil`, `deksiotites`, `skill`, `epikoinonia`, `bamboo`, `ink-still`, `work`, `sink`) were sampled, not read line by line. Their scene structure and main mechanisms are described; exact timings are not.
- **Not confirmed:** the WordPress multilingual plugin (Polylang vs WPML), the SEO plugin, and whether the art is hand-painted or AI-assisted.
- **Originality and licensing.** The concept, illustrations, character and code belong to the site's author. Use this document to learn the techniques and build your own art direction; do not reuse their images, mascot, copy or code.
- The site is live and evolving; asset names and chunk hashes in this doc are as of the date at the top.

Sources: [d-a-d.gr/en/](https://d-a-d.gr/en/), [Work](https://d-a-d.gr/en/portfolio/), [Big Blue case study](https://d-a-d.gr/en/portfolio/big-blue-tinos/), [Profile](https://d-a-d.gr/en/profile/), [Skills](https://d-a-d.gr/en/skills/), [Custom WordPress](https://d-a-d.gr/en/skills/custom-wordpress/), [Contact](https://d-a-d.gr/en/contact/) and their shipped JS/CSS bundles.
