---
description: Work on one task from docs/TASKS.md using the standard workflow
argument-hint: <task-id e.g. T1.4> [extra notes]
---

Work on task **$ARGUMENTS** for the Switchbacks portfolio.

1. Read `CLAUDE.md`, the task's row in `docs/TASKS.md`, every SRS section it references (`docs/SRS.md`) and, for
   anything visual or copy-related, `docs/CONCEPT.md` and `docs/CONTENT-SOURCES.md`.
2. Check its dependencies are `[x]`. If not, stop and tell me which are missing.
3. Make sure the working tree is clean, then create a branch `t<epic>-<n>-<short-name>` from `main`.
4. Mark the task `[~]` in `docs/TASKS.md`.
5. Write a short plan: approach, files to create/change, new dependencies (with reason and size), tests to add,
   how I will verify it. **Wait for my "go" before writing code** unless I said "no plan needed".
6. Implement. Use context7 for current library docs. Put pure logic in `src/lib` with Vitest tests.
7. Verify: `pnpm check` passes; for UI work start `pnpm dev`, check next-devtools for errors and load the page with
   the Playwright MCP (desktop + 390 px wide), look at a screenshot, and check the console is clean.
8. When the "Done when" is met, run `/checkpoint`.
9. Finish with: what changed, how I can see it, anything I should judge visually, and the suggested next task.
