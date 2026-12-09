// JS budgets (NFR-P2, T0.8): which scripts a prerendered page loads first, and whether each
// page stays under its gzip budget. Pure; scripts/check-bundle.ts reads the build and calls it.

/** Scripts a modern browser loads on first paint: `<script src>` tags under /_next/static,
 *  without `nomodule` (legacy polyfills that modern browsers skip). De-duplicated, in order. */
export function firstLoadScripts(html: string): string[] {
  const tags = html.match(/<script\b[^>]*>/gi) ?? [];
  const srcs: string[] = [];
  for (const tag of tags) {
    if (/\bnomodule\b/i.test(tag)) continue;
    const src = /\bsrc="([^"]+)"/i.exec(tag)?.[1];
    if (src?.startsWith("/_next/static/") && src.endsWith(".js") && !srcs.includes(src)) {
      srcs.push(src);
    }
  }
  return srcs;
}

export interface Budgets {
  /** Default first-load gzip budget per page, in kB (1 kB = 1024 bytes). */
  firstLoadKb: number;
  /** Per-route overrides, e.g. { "/highway": 120 }. */
  routes?: Record<string, number>;
  /** Largest single lazy chunk allowed, in kB gzip (keeps any one import() reasonable). */
  maxChunkKb: number;
}

export interface PageSize {
  route: string;
  firstLoadBytes: number;
}

export interface ChunkSize {
  file: string;
  bytes: number;
}

/** Human-readable budget breaches; empty when everything fits. */
export function checkBudgets(pages: PageSize[], chunks: ChunkSize[], budgets: Budgets): string[] {
  const kb = (bytes: number) => bytes / 1024;
  const problems: string[] = [];
  for (const page of pages) {
    const limit = budgets.routes?.[page.route] ?? budgets.firstLoadKb;
    if (kb(page.firstLoadBytes) > limit) {
      problems.push(
        `${page.route}: first-load JS ${kb(page.firstLoadBytes).toFixed(1)} kB gzip is over its ${limit} kB budget`,
      );
    }
  }
  for (const chunk of chunks) {
    if (kb(chunk.bytes) > budgets.maxChunkKb) {
      problems.push(
        `${chunk.file}: ${kb(chunk.bytes).toFixed(1)} kB gzip is over the ${budgets.maxChunkKb} kB single-chunk budget`,
      );
    }
  }
  return problems;
}

/** "index" -> "/", "drive" -> "/drive", "stops/sentinel" -> "/stops/sentinel". */
export function routeFromHtmlFile(relativePath: string): string {
  const name = relativePath.replace(/\\/g, "/").replace(/\.html$/, "");
  return name === "index" ? "/" : `/${name.replace(/\/index$/, "")}`;
}
