import type { Metadata } from "next";
import { site } from "#content";
import { DriveReadout } from "@/src/drive/scroll/DriveReadout";
import { ScrollDriver } from "@/src/drive/scroll/ScrollDriver";

// Preview of the drive while it is being built (T1.4); moves to / at milestone M2.
export const metadata: Metadata = {
  title: site.drivePreview?.title ?? site.title,
  robots: { index: false, follow: false },
};

export default function DrivePreview() {
  return (
    <main className="relative">
      <header className="fixed inset-x-0 top-0 p-4 text-center">
        <h1 className="text-xl font-semibold">{site.drivePreview?.title ?? site.title}</h1>
        {site.drivePreview && <p className="text-sm">{site.drivePreview.note}</p>}
      </header>
      <ScrollDriver />
      <DriveReadout />
    </main>
  );
}
