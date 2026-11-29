# Switchbacks

Vedant Kulkarni's portfolio: a scroll-driven 3D drive up a Himalayan road. Nine stops, one story.

> Status: setup complete, build starting at task T0.1. See `docs/TASKS.md`.

## Docs

| File | What it is |
| --- | --- |
| `docs/SRS.md` | Requirements, 3D world spec, architecture, milestones, task breakdown |
| `docs/TASKS.md` | Task tracker and progress log |
| `docs/CONCEPT.md` | Creative brief: story, copy drafts, palette, motion rules |
| `docs/CONTENT-SOURCES.md` | The only facts the site may use |
| `docs/reference/dad-teardown.md` | Teardown of d-a-d.gr (motion and performance patterns) |

## Working with Claude Code

Prerequisites on your Mac: Node 22 (`nvm use`), pnpm (`corepack enable pnpm`), Git, Google Chrome,
Claude Code.

```bash
cd ~/Documents/story
claude
```

The Claude Code project config is committed in `.claude/` (settings, hooks, slash commands, agents) and
`.mcp.json` (MCP servers). On first start, approve the project MCP servers (`/mcp` shows their status):

| Server | Purpose |
| --- | --- |
| next-devtools | Live errors, routes and logs from the running Next.js 16 dev server |
| playwright | Drive a browser: load pages, click, screenshot, accessibility snapshot |
| chrome-devtools | Performance traces, network, console in Chrome |
| context7 | Up-to-date library docs (Next, R3F, drei, GSAP, Tailwind) |
| vercel | Deployments and logs (sign in via `/mcp` once the project is on Vercel) |

Slash commands: `/task T0.1`, `/checkpoint`, `/next`, `/review`.
Agents: `code-reviewer`, `three-specialist`, `a11y-auditor`, `perf-auditor`.

Personal overrides go in `.claude/settings.local.json` and `CLAUDE.local.md` (both git-ignored).
