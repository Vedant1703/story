import type { Metadata } from "next";
import { site } from "#content";
import { DriveReadout } from "@/src/drive/scroll/DriveReadout";
import { DebugLoader } from "@/src/drive/debug/DebugLoader";
import { DriveNav } from "@/src/drive/scroll/DriveNav";
import { ScrollDriver } from "@/src/drive/scroll/ScrollDriver";
import { StopOverlays } from "@/src/drive/stops/StopOverlays";
import { DriveWorld } from "@/src/drive/world/DriveWorld";

// Preview of the drive while it is being built (T1.4); moves to / at milestone M2.
export const metadata: Metadata = {
  title: site.drivePreview?.title ?? site.title,
  robots: { index: false, follow: false },
};

export default function DrivePreview() {
  return (
    <main className="relative">
      {/* Ignition's title is the page's h1 (StopOverlays); this banner is just a note. */}
      {site.drivePreview && (
        <aside className="fixed inset-x-3 top-3 z-10 mx-auto max-w-2xl rounded-md bg-paper/90 px-3 py-2 text-center text-small">
          {site.drivePreview.note}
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
