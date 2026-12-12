import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// Content: `pnpm build` runs `velite build` first (so invalid content fails the build before
// Next starts). In `next dev`, also watch content/ and rebuild .velite on change. The env guard
// stops Next's worker processes from starting extra watchers.
async function startContentWatcher() {
  if (process.env.VELITE_STARTED) return;
  process.env.VELITE_STARTED = "1";
  const { build } = await import("velite");
  // Non-strict in dev: a typo is reported without killing the watcher.
  await build({ watch: true, clean: false, strict: false });
}

export default async function config(phase: string): Promise<NextConfig> {
  if (phase === PHASE_DEVELOPMENT_SERVER) await startContentWatcher();

  return {
    cacheComponents: true,
    // The drive was previewed at /drive until milestone M2 moved it to the homepage. Old links
    // keep working: the query (?tier, ?debug) carries over and the browser keeps the #stop-NN.
    async redirects() {
      return [{ source: "/drive", destination: "/", permanent: true }];
    },
    partialPrefetching: true,
    turbopack: {
      rules: {
        "*.css": {
          loaders: ["@tailwindcss/turbopack"],
          as: "*.css",
        },
      },
    },
  };
}
