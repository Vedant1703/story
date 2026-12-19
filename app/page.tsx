import type { Metadata } from "next";
import { site } from "#content";
import { pageMetadata } from "@/src/lib/siteMetadata";
import { SkipLink } from "@/src/components/SkipLink";
import { DriveReadout } from "@/src/drive/scroll/DriveReadout";
import { DebugLoader } from "@/src/drive/debug/DebugLoader";
import { DriveNav } from "@/src/drive/scroll/DriveNav";
import { ScrollDriver } from "@/src/drive/scroll/ScrollDriver";
import { StopOverlays } from "@/src/drive/stops/StopOverlays";
import { DriveWorld } from "@/src/drive/world/DriveWorld";

export const metadata: Metadata = pageMetadata({
  title: site.title,
  description: site.description,
  path: "/",
});

// The homepage is the drive (SRS 1.2, FR-D1). /drive redirects here (next.config.ts).
export default function Home() {
  return (
    <main className="relative">
      {/* NFR-A3: the first focusable element skips to the 2-minute version. */}
      <SkipLink href={site.skipDrive.href}>{site.skipDrive.label}</SkipLink>
      {/* Ignition's title is the page's h1 (StopOverlays); this banner is just a note. */}
      {site.wipNote && (
        <aside className="fixed inset-x-3 top-3 z-10 mx-auto max-w-2xl rounded-md bg-paper/90 px-3 py-2 text-center text-small">
          {site.wipNote}
        </aside>
      )}
      <DriveWorld />
      <ScrollDriver />
      <StopOverlays />
      <DriveNav />
      <DebugLoader />
      <DriveReadout />
    </main>
  );
}
