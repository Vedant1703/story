---
description: Run checks, update the task tracker and make a proper checkpoint commit
argument-hint: [task-id] [optional commit note]
---

Create a checkpoint commit for: $ARGUMENTS

1. Run `pnpm check` (typecheck, lint, unit tests). If `package.json` does not exist yet, skip this step.
   If anything fails, fix it first (or stop and report if the fix is out of scope).
2. Run `git status` and `git diff --stat`. Make sure no secrets, `.env*` files, large binaries (> 2 MB) or build
   output are staged. Exclude anything unrelated to the task.
3. Update `docs/TASKS.md`: set the task to `[x]` only if its "Done when" is fully met (otherwise keep `[~]`), and
   add a row to the progress log (date, task, short note).
4. Stage the relevant files explicitly (no blanket `git add .` if unrelated files changed).
5. Commit with Conventional Commits:
   - Subject: `<type>(<scope>): <imperative summary> [<task-id>]`, max 72 chars.
     Types: feat, fix, refactor, perf, test, docs, style, build, ci, chore. Scopes: drive, world, stops, hud,
     audio, content, pages, a11y, perf, infra, docs.
   - Body: what changed and why, new dependencies with reason, how it was verified, follow-ups.
6. Show me `git log --oneline -5`. Do not push or merge unless I ask.
