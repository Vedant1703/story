# Switchbacks — Vedant Kulkarni's portfolio

A scroll-driven 3D drive up a stylised Himalayan road. Nine stops tell Vedant's story; the summit is contact.

- Spec (requirements, 3D world, architecture): `docs/SRS.md`
- Task tracker (IDs like `T2.3`, each with "Done when"): `docs/TASKS.md`
- Creative brief (story, copy drafts, palette, motion rules): `docs/CONCEPT.md`
- Allowed facts about Vedant: `docs/CONTENT-SOURCES.md` — never invent facts, numbers or links
- Background reading on motion/perf patterns: `docs/reference/dad-teardown.md`

## Stack

Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind CSS v4 · pnpm · Node 22 LTS
React Three Fiber v9 + drei + @react-three/postprocessing · three.js
GSAP (ScrollTrigger, SplitText, Flip, MotionPath, DrawSVG) + Lenis driven by `gsap.ticker`
Zustand · Velite + Zod content · Vitest · Playwright + @axe-core/playwright · Lighthouse CI · Vercel

Use the context7 MCP server for current docs of these libraries before writing non-trivial code against them
(APIs change: Next 16, R3F v9, Tailwind v4, GSAP 3.13+).

## Commands (once T0.1 exists)

```
pnpm dev            # next dev
pnpm build          # production build
pnpm typecheck      # tsc --noEmit
pnpm lint           # eslint
pnpm test           # vitest run
pnpm test:e2e       # playwright test
pnpm check          # typecheck + lint + test (run before every commit)
```

Scripts added later: `pnpm gen:terrain`, `pnpm fetch:stats`, `pnpm photos`, `pnpm posters`.

## Working rules

1. **One task ID per session.** Read its row in `docs/TASKS.md` and the SRS sections it touches. Plan first, list
   the files you will change, then implement until its "Done when" is met. Do not start the next task unprompted.
2. **Mark progress.** Set the task to `[~]` when starting and `[x]` when done; add a row to the progress log.
3. **Commit at checkpoints** with Conventional Commits and the task ID, e.g.
   `feat(drive): map scroll progress to road position [T1.4]`. Run `pnpm check` first. Never commit secrets,
   never force-push, never rewrite pushed history.
4. **Pure logic lives in `src/lib`** with Vitest tests (route, smoothing, timeOfDay, tier, tokenBucket, tollRace).
   Components stay thin.
5. **Single source of truth:** the scroll layer writes the drive store; 3D scene, HUD, overlays and audio only read
   it. Read store values inside `useFrame` via `getState()` — never trigger React re-renders per frame.
6. **All copy in `content/`**, never hard-coded in components. Placeholders use `TODO(content)`.
7. **Accessibility is not optional:** every visual element has an HTML equivalent; canvases are `aria-hidden`;
   full keyboard support; respect `prefers-reduced-motion`.
8. **Tiers:** every 3D feature declares behaviour for `high | medium | low | lite`. Lite = no WebGL.
9. **three.js hygiene:** dispose geometries, materials, textures and render targets on unmount; reuse vectors in
   `useFrame` (no allocations per frame); instancing for repeated meshes.
10. **Budgets:** JS before the 3D world < 150 kB gzip; whole 3D payload < 3 MB streamed per stop; LCP < 2 s.
    Justify every new dependency in the commit body.
11. **Visual judgement belongs to Vedant.** For look/feel/timing work, expose values in the `?debug` leva panel
    and ask for review instead of guessing.
12. **Verify in the browser.** With `pnpm dev` running, use the next-devtools MCP for runtime/compile errors and the
    Playwright or Chrome DevTools MCP to load the page, take screenshots and check console errors before calling
    a UI task done. Use Chrome DevTools performance traces for perf tasks.

## Conventions

- Folders: see SRS §6.1 (`app/`, `src/drive`, `src/lib`, `src/store`, `content/`, `scripts/`, `tests/`).
- Components PascalCase, hooks `useX`, lib functions camelCase, one main export per file, named after it.
- Styling: tokens in `src/styles/tokens.css` (CSS variables) consumed by Tailwind v4 `@theme`.
- Toon materials only via `src/drive/world/materials.ts`.
- Tests: `tests/unit/**` (Vitest), `tests/e2e/**` (Playwright), `tests/visual/**`.
- Branches: `t<epic>-<n>-short-name`, e.g. `t1-4-scroll-mapping`. Merge to `main` when the task is done.

## Slash commands and agents

- `/task T1.4` — run the standard task workflow
- `/checkpoint` — run checks, update tracker, make a proper commit
- `/next` — pick the next unblocked task from the tracker
- `/review` — get an independent review before merging
- Agents in `.claude/agents/`: `code-reviewer`, `three-specialist`, `a11y-auditor`, `perf-auditor`
