# Switchbacks — Creative concept

Condensed from the concept doc "Vedant Kulkarni — Portfolio Concept: Switchbacks". This is the creative brief:
story, copy drafts, devices, palette and motion rules. Requirements live in `docs/SRS.md`.

> All copy below is a **draft**. Lines marked `[CONFIRM]` need Vedant's real details before they ship.

## 1. The idea in one line

The portfolio is a drive up a winding Himalayan road. Scrolling is driving. Each hairpin bend is a chapter;
each stop reveals a project, a skill or a fact about Vedant; the summit is where the visitor meets him.

Why it fits him: mountains and travel, cars and driving, photography, rhythm (tabla, dance), social work,
leadership and teamwork, and systems engineering all map naturally onto a road trip.

## 2. Art direction: "Himalayan travel poster"

- Flat, layered illustration like vintage Indian travel / national-park posters: big simple shapes, ridges fading
  into haze, fine grain, hand-lettered titles. Warm and optimistic (not a dark developer site).
- **Time of day = progress:** pink dawn on the plains > bright noon in the pines > golden hour at the pass >
  starry night with a campfire at the summit.
- **Indian road culture is the voice:** yellow-topped highway milestone stones, witty Border Roads
  Organisation (BRO)-style signboards, a dhaba, prayer flags, a toll plaza.
- **One hero object:** a small, friendly, original, unbranded car. No real car models or logos.

## 3. The route (9 stops, bottom to top)

| # | Stop | Time of day | Reveals | Interaction |
| --- | --- | --- | --- | --- |
| 00 | Ignition | before dawn | Name, one-liner, two paths | Hold Space to rev; "Start the drive" / "Take the highway" |
| 01 | Learner's road | dawn | Origin: SlayerConnect | L-plate peels off as you pass |
| 02 | The town | morning | About: studying, how I work, off the road | Signboard panels, interest fact cards, festival dancer |
| 03 | Checkpoint | pines | Sentinel (rate limiter) | Honk to send cars, 429 sign, "control room down" fail-open toggle |
| 04 | Crossroads | late morning | Opensource Compass + leading the FOSS convoy + mentoring | Compass needle settles on a score; convoy joins |
| 05 | The dhaba | noon | BawarchiAI + Seraphim social work | Pots resize with forecast; tiffins go to an NGO van |
| 06 | Toll plaza | afternoon | CashPilot AI | "Tap twice" race: one charge, one idempotent replay; 599-dot test strip |
| 07 | Rally stage | golden hour | Hackathons and contests | Results board; LeetCode/Codeforces ratings become terrain ridges |
| 08 | Summit camp | night | Photos, tabla, contact | Photo prints, playable tabla (D F J K), postcard form |

Rule for every stop: **one idea, one thing to touch, one door to explore further.**

## 4. Copy drafts per stop

**00 Ignition.** Title: "Vedant Kulkarni. Let's take a drive." Line: "Frontend and systems engineer. Mountain
person. Occasional tabla player." Buttons: "Start the drive" · "Take the highway (2-min version)".

**01 Learner's road.** Billboard: "SlayerConnect — my first themed UI: a Demon Slayer-styled developer search,
plain HTML, CSS and JS." Sign: "Every expert was once on L-plates."

**02 The town.** Studying: "CS and Business at IIIT Lucknow." How I work: "I like to take the wheel. I can drive
solo. Road trips with a team are never boring." Off the road: dance, tabla, travel, photos, cars (icons → fact cards).

**03 Checkpoint · Sentinel.** "Distributed rate limiter in Go. 50,000+ requests per second per node at 2 ms p99.
Fails open when Redis is down." 429 sign: "Too many vehicles. Wait your turn." Sign: "Fail open, not off the cliff."

**04 Crossroads · Opensource Compass.** "Five Go microservices that score GitHub repos 0–100 for first-time
contributors." Convoy: "I led development at a college FOSS event with 10+ contributors." Mentoring: "I teach MERN
to 180+ students at Axios." Sign: "Lead the convoy, but check the mirrors."

**05 The dhaba · BawarchiAI.** "A zero-waste canteen planner (team project): forecast what will be eaten, route the
rest to NGOs." Link to Seraphim: "Technology I care about most is the kind that feeds someone." Sign: "Cook what's
eaten, share what's left." `[CONFIRM]` Vedant's role, teammates to credit, which impact numbers are real.

**06 Toll plaza · CashPilot AI.** "Receivables and payments on PayPal Invoicing. Money is never charged twice."
Sign: "Pay once. Even if you tap twice." Strip: "599 tests · 18 E2E · WCAG checked · 360 px."

**07 Rally stage.** Board: "DevMatrix — 1st (CampusEx)", "Reckon 7.0 — 1st", "Flipkart GRiD — semifinal".
Ridges: LeetCode peak 1858 (Knight, top 6.04%), Codeforces 1417 (Specialist).

**08 Summit camp.** "Wish you were here." Postcard form + links. Final line: "The road keeps going. Want to drive
the next stretch together?"

## 5. Personality devices

- **Milestone stones (fun facts).** Yellow-topped stones with a fact and a playful "distance"; click to tip over and
  read a card. Drafts: `TABLA · 16 BEATS` ("Teental has 16 beats; a rate limiter is also just a very strict
  rhythm."), `DANCE FLOOR · 0 KM` ("Dance club taught me what no linter does: timing is everything."),
  `PEAKS VISITED · [n]` `[CONFIRM]`, `SHUTTER COUNT · [n]` `[CONFIRM]`, `TOP 6.04%`, `180+ STUDENTS`,
  `DREAM DRIVE` `[CONFIRM]`. Collect all → small reward.
- **BRO-style signboards** in Vedant's voice (lines above; more `[CONFIRM]`).
- **Viewfinder:** at each stop the frame becomes a camera viewfinder, clicks, and drops a print into a film strip.
- **Rhythm:** optional sound (off by default); UI sounds are tabla bols (na on hover, dha on click, tin on flips);
  transitions land on the beat when sound is on; playable tabla at the summit.
- **Dashboard HUD:** speedometer (scroll velocity), altimeter (progress), trip meter (stops visited), sound toggle,
  map for fast travel. Phone: a single altimeter pill.

## 6. Design system

### Scene palettes (blended by scroll position)

| Time | Sky top > horizon | Land | Accent |
| --- | --- | --- | --- |
| Dawn (plains) | #2B2D5C > #F6B9A4 | #C98B7B, #8E6A73 | Peach #F6C9B8 |
| Noon (pines) | #7FB9E6 > #DDEFF5 | Pine #2F5D50, meadow #9DBF7A | Prayer-flag red #D8443A |
| Golden hour (pass) | #E9774A > #F7D08A | Rust #A8553D, rock #6B4E45 | Saffron #F2A541 |
| Night (summit) | #0E1330 > #2B3A67 | Snow #DCE3F0, ridge #1B2340 | Campfire #FF8A3D |

### UI tokens (constant)

| Token | Value | Use |
| --- | --- | --- |
| `--paper` | #F6EFE3 | Panels, cards, postcard |
| `--ink` | #1F1A17 | Text |
| `--ink-soft` | #6B625B | Secondary text |
| `--milestone` | #F5C518 | Stone tops, highlights, focus ring |
| `--asphalt` | #3A3A3C | Dashboard, buttons |
| `--sign` | #1E5B3A on #FFFFFF text | Road-sign panels |

Text always sits on `--paper` or `--asphalt` panels, never directly on the changing sky. Verify WCAG AA.

### Type

- Display: Bricolage Grotesque (Google Fonts). Body: Satoshi or General Sans (Fontshare).
- Signs / HUD numbers: Overpass, tabular figures. Devanagari for bols: Mukta or Tiro Devanagari Hindi (subset).

### Motion rules

1. Driving feel: everything tied to the road uses inertia (damped follow). The car never teleports.
2. Rhythm: stop entrances follow a 4-beat count (scene settles → title → interaction → door), ~0.4 s per beat.
3. One thing moves at a time in the foreground; the background can keep living.
4. Text never bounces; physical objects (stones, needles, cars) do.
5. Reversible: scrolling back drives back down.
6. Reduced motion and `/highway` give the full story without camera motion.

## 7. Site map

`/` the drive · `/highway` recruiter view · `/stops/[slug]` project stories (sentinel, compass, bawarchi,
cashpilot, campusex) · `/roll` photo roll · `/garage` how it was built · `/logbook` optional notes.

Project page template: postcard header → why this stop exists → route map (architecture) → the interface
(screens at desktop + 360 px) → rough patches (2–3 hard problems) → distance covered (numbers with proof) → next stop.
