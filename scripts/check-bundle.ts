// pnpm budget: fails when a page's first-load JS or any single JS chunk is over budget (T0.8).
// Run after `pnpm build`. Reads the prerendered HTML in .next/server/app and gzips what it loads.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { gzipSync } from "node:zlib";
import {
  checkBudgets,
  firstLoadScripts,
  routeFromHtmlFile,
  type Budgets,
  type ChunkSize,
  type PageSize,
} from "../src/lib/bundleBudget.ts";

const root = process.cwd();
const appDir = join(root, ".next/server/app");
const staticDir = join(root, ".next/static");
const budgets = JSON.parse(readFileSync(join(root, "budgets.json"), "utf8")) as Budgets;

const gzipped = new Map<string, number>();
const gzipSize = (file: string) => {
  let size = gzipped.get(file);
  if (size === undefined) {
    size = gzipSync(readFileSync(file), { level: 9 }).length;
    gzipped.set(file, size);
  }
  return size;
};

function walk(dir: string, ext: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return walk(path, ext);
    return entry.name.endsWith(ext) ? [path] : [];
  });
}

const pages: PageSize[] = walk(appDir, ".html")
  .filter((file) => !relative(appDir, file).startsWith("_")) // _not-found, _global-error
  .map((file) => {
    const scripts = firstLoadScripts(readFileSync(file, "utf8"));
    const bytes = scripts.reduce(
      (sum, src) => sum + gzipSize(join(staticDir, src.slice("/_next/static/".length))),
      0,
    );
    return { route: routeFromHtmlFile(relative(appDir, file)), firstLoadBytes: bytes };
  })
  .sort((a, b) => a.route.localeCompare(b.route));

const chunks: ChunkSize[] = walk(join(staticDir, "chunks"), ".js").map((file) => ({
  file: relative(root, file),
  bytes: gzipSize(file),
}));

const kb = (bytes: number) => (bytes / 1024).toFixed(1);
console.log("First-load JS (gzip):");
for (const page of pages) {
  const limit = budgets.routes?.[page.route] ?? budgets.firstLoadKb;
  console.log(`  ${page.route.padEnd(24)} ${kb(page.firstLoadBytes).padStart(6)} kB / ${limit} kB`);
}
const largest = [...chunks].sort((a, b) => b.bytes - a.bytes)[0];
if (largest)
  console.log(`Largest chunk: ${largest.file} ${kb(largest.bytes)} kB / ${budgets.maxChunkKb} kB`);

if (pages.length === 0) {
  console.error("No prerendered pages found: run `pnpm build` first.");
  process.exit(1);
}
const problems = checkBudgets(pages, chunks, budgets);
if (problems.length > 0) {
  console.error(`\nBudget broken:\n${problems.map((p) => `  ✗ ${p}`).join("\n")}`);
  process.exit(1);
}
console.log("All JS budgets met.");
