// T0.4 "Done when": invalid content fails the build with a clear error.
// Each case copies content/ into a scratch folder, breaks one thing, and runs the real
// `velite build --strict` (as `pnpm build` does) against it with the project's own schemas.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const repo = resolve(__dirname, "../..");
// Inside node_modules so the compiled config can still resolve `velite`; ignored by git/lint.
const scratchRoot = join(repo, "node_modules/.cache/content-build-test");
const velite = join(repo, "node_modules/.bin/velite");
const dirs: string[] = [];

function scratchContent(mutate: (dir: string) => void) {
  mkdirSync(scratchRoot, { recursive: true });
  const dir = mkdtempSync(join(scratchRoot, "case-"));
  dirs.push(dir);
  cpSync(join(repo, "content"), join(dir, "content"), { recursive: true });
  writeFileSync(
    join(dir, "velite.config.ts"),
    `import { createContentConfig } from ${JSON.stringify(join(repo, "velite.config"))};\n` +
      `export default createContentConfig("content", ".velite");\n`,
  );
  mutate(join(dir, "content"));
  return dir;
}

function edit(file: string, from: string | RegExp, to: string) {
  const before = readFileSync(file, "utf8");
  const after = before.replace(from, to);
  if (after === before) throw new Error(`test setup: ${String(from)} not found in ${file}`);
  writeFileSync(file, after);
}

function build(dir: string, env: Record<string, string> = {}) {
  const res = spawnSync(velite, ["build", "--strict", "-c", join(dir, "velite.config.ts")], {
    cwd: repo,
    encoding: "utf8",
    env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0", ...env },
  });
  // Strip ANSI colours so assertions read like the terminal output.
  const output = `${res.stdout}${res.stderr}`.replace(/\x1b\[[0-9;]*m/g, "");
  return { status: res.status, output };
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("content build", { timeout: 30_000 }, () => {
  it("accepts the real content/ folder and works out stop t from anchors", () => {
    const dir = scratchContent(() => {});
    const { status, output } = build(dir);
    expect(output).not.toContain("Schema validation failed");
    expect(status).toBe(0);

    const stops = JSON.parse(readFileSync(join(dir, ".velite/stops.json"), "utf8")) as {
      id: string;
      t: number;
    }[];
    const ts = stops.map((s) => s.t);
    expect(stops[0]).toMatchObject({ id: "ignition", t: 0 });
    expect(stops.at(-1)!.id).toBe("summit");
    expect(stops.at(-1)!.t).toBeCloseTo(1, 12);
    ts.slice(1).forEach((t, i) => expect(t).toBeGreaterThan(ts[i]!));
  });

  it("fails on an out-of-range value and names the file and field", () => {
    const dir = scratchContent((c) => edit(join(c, "stones.yaml"), /^  t: 0\.08$/m, "  t: 1.5"));
    const { status, output } = build(dir);
    expect(status).not.toBe(0);
    expect(output).toContain("content/stones.yaml");
    expect(output).toMatch(/t must be between 0 and 1\s+\[0\]\.t/);
    expect(output).toContain("Schema validation failed");
  });

  it("fails on a road point outside the world", () => {
    const dir = scratchContent((c) =>
      edit(
        join(c, "route.yaml"),
        "{ id: hairpin-1, at: [342, 50, 380] }",
        "{ id: hairpin-1, at: [342, 50, 980] }",
      ),
    );
    const { status, output } = build(dir);
    expect(status).not.toBe(0);
    expect(output).toContain("content/route.yaml");
    expect(output).toMatch(/z must be within -600\.\.600 m\s+points\.\[2\]\.at\.\[2\]/);
  });

  it("fails when a stop anchors to a point that is not on the road", () => {
    const dir = scratchContent((c) =>
      edit(join(c, "stops.yaml"), /^  anchor: hairpin-3$/m, "  anchor: hairpin-33"),
    );
    const { status, output } = build(dir);
    expect(status).not.toBe(0);
    expect(output).toContain(
      '✗ stops.yaml › checkpoint: anchor "hairpin-33" is not a point id in route.yaml',
    );
  });

  it("fails on an unknown enum value with the allowed options", () => {
    const dir = scratchContent((c) =>
      edit(join(c, "stops.yaml"), /^  timeOfDay: night$/m, "  timeOfDay: midnight"),
    );
    const { status, output } = build(dir);
    expect(status).not.toBe(0);
    expect(output).toMatch(/timeOfDay must be dawn, noon, golden or night\s+\[8\]\.timeOfDay/);
  });

  it("fails when a photo is missing its alt text", () => {
    const dir = scratchContent((c) =>
      writeFileSync(
        join(c, "photos.yaml"),
        "- { id: camp, src: /photos/camp.avif, alt: '', caption: Summit camp }\n",
      ),
    );
    const { status, output } = build(dir);
    expect(status).not.toBe(0);
    expect(output).toMatch(/alt text is required for every photo\s+\[0\]\.alt/);
  });

  it("fails on a broken cross-reference and lists every problem", () => {
    const dir = scratchContent((c) => {
      edit(join(c, "stops.yaml"), /^  projectSlug: sentinel$/m, "  projectSlug: sentinal");
      edit(join(c, "stones.yaml"), /^- id: tabla\n(  .*\n)+\n/m, "");
    });
    const { status, output } = build(dir);
    expect(status).not.toBe(0);
    expect(output).toContain("Content check failed (2 problems)");
    expect(output).toContain(
      '✗ stops.yaml › checkpoint: projectSlug "sentinal" has no matching content/projects/sentinal.mdx',
    );
    expect(output).toContain("✗ stones.yaml: expected 7-12 milestone stones, found 6");
  });

  it("warns about TODO(content) by default, and fails with CONTENT_STRICT=1", () => {
    const relaxed = build(scratchContent(() => {}));
    expect(relaxed.status).toBe(0);
    expect(relaxed.output).toMatch(/TODO\(content\) placeholders remain/);

    const strict = build(
      scratchContent(() => {}),
      { CONTENT_STRICT: "1" },
    );
    expect(strict.status).not.toBe(0);
    expect(strict.output).toContain("CONTENT_STRICT=1 and");
    expect(strict.output).toContain("• stones › peaks › story");
  });
});
