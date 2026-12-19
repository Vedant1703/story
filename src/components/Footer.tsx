// Shared footer on secondary pages (FR-G6, T0.5): the way back to the road, contact links and a
// note, all from content.
import { site } from "#content";
import { Button } from "./Button";

export function Footer() {
  const { footer } = site;
  return (
    <footer aria-label={footer.label} className="mt-auto bg-asphalt text-paper print:hidden">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Button href={footer.backToRoad.href} variant="secondary" className="self-start">
          {footer.backToRoad.label}
        </Button>
        <ul className="flex flex-wrap gap-x-2">
          {footer.links.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="flex min-h-11 items-center rounded-sm px-2 font-semibold underline underline-offset-4"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        <p className="text-small">{footer.note}</p>
      </div>
    </footer>
  );
}
