// Shared header on secondary pages (FR-G6, T0.5): the logo goes home, then Work, Roll, Highway
// and Contact from content. Server-rendered; only the nav links (HeaderNav) run on the client.
import { site } from "#content";
import Link from "next/link";
import { HeaderNav } from "./HeaderNav";

export function Header() {
  return (
    <header className="border-b border-ink/10 bg-paper print:hidden">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-8">
        <Link
          href="/"
          className="flex min-h-11 items-center rounded-sm font-display text-h3 font-semibold"
        >
          {site.name}
        </Link>
        <HeaderNav label={site.nav.label} items={site.nav.items} />
      </div>
    </header>
  );
}
