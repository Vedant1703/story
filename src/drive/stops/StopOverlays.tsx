// The nine stop panels (FR-S9): server-rendered HTML that is the source of truth for the drive's
// copy and accessibility. Every panel is real, in-order page content (never display:none), so a
// screen reader reads the whole story and Tab moves through it stop by stop (NFR-A1/A2).
//
// Each panel sits in a box at its stop's place in the scroll and is pinned (sticky) while the car
// is at that stop; OverlayFader fades it by stop weight. Without JavaScript the panels simply
// stay visible and scroll past in order.
import { site, stops } from "#content";
import { fillTemplate, overlayBoxes, placeFromKicker } from "@/src/lib/overlay";
import { driveMap, SCROLL_VH_PER_STOP } from "../scroll/driveConfig";
import { OverlayFader } from "./OverlayFader";
import { StopAnnouncer } from "./StopAnnouncer";

const boxes = overlayBoxes(driveMap, stops.length, stops.length * SCROLL_VH_PER_STOP);

/** Deep-link id for stop i: "stop-05" (T1.6 hash links). */
export const stopAnchorId = (index: number) => `stop-${String(index).padStart(2, "0")}`;

export function StopOverlays() {
  const announcements = Object.fromEntries(
    stops.map((s, i) => [
      s.id,
      fillTemplate(site.drive.announceStop, {
        position: i + 1,
        total: stops.length,
        place: placeFromKicker(s.kicker),
        title: s.title,
      }),
    ]),
  );

  return (
    <section aria-label={site.drive.stopsLabel} className="pointer-events-none absolute inset-0">
      {stops.map((stop, i) => {
        const box = boxes[i]!;
        const headingId = `${stopAnchorId(i)}-title`;
        const Heading = i === 0 ? "h1" : "h2";
        return (
          <article
            key={stop.id}
            id={stopAnchorId(i)}
            aria-labelledby={headingId}
            className="absolute inset-x-0"
            style={{ top: `${box.top}vh`, height: `${box.height}vh` }}
          >
            <div className="sticky top-0 flex h-screen items-end justify-center px-3 pb-28 sm:justify-start sm:px-8 sm:pb-8">
              <div
                data-stop-panel={stop.id}
                className="pointer-events-auto w-full max-w-md rounded-lg bg-paper p-5 text-ink shadow-lg will-change-[opacity,transform]"
              >
                <p className="text-sm font-medium text-ink-soft">{stop.kicker}</p>
                <Heading id={headingId} className="mt-1 text-2xl leading-tight font-semibold">
                  {stop.title}
                </Heading>
                <p className="mt-3 leading-relaxed">{stop.body}</p>
                {stop.links && stop.links.length > 0 && (
                  <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
                    {stop.links.map((link) => (
                      <li key={link.href}>
                        <a
                          href={link.href}
                          className="rounded-sm font-medium underline underline-offset-4 outline-ink focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </article>
        );
      })}
      <OverlayFader />
      <StopAnnouncer announcements={announcements} />
    </section>
  );
}
