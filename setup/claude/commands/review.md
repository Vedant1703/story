---
description: Independent review of the current branch before merging
---

Review the changes on the current branch against `main` (`git diff main...HEAD`).

Use the `code-reviewer` agent for correctness and conventions. Also use:
- `three-specialist` if anything under `src/drive/world`, shaders or R3F changed,
- `a11y-auditor` if UI, overlays, forms or keyboard handling changed,
- `perf-auditor` if dependencies, loading, 3D assets or per-frame code changed.

Collect their findings into one list ordered by severity (blocker, should fix, nit), each with file:line and a
concrete fix. Do not change code yet; ask me which findings to apply.
