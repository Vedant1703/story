"use client";

// The header's nav links (FR-G6). A client component only to mark the current page with
// aria-current; the links come in as props from Header (no #content in client code).
import Link from "next/link";
import { usePathname } from "next/navigation";

export interface NavItem {
  label: string;
  href: string;
}

export function HeaderNav({ label, items }: { label: string; items: readonly NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-x-1 gap-y-1">
        {items.map((item) => {
          const current = !item.href.includes("#") && pathname === item.href;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                // TODO(T0.6, T6.3): drop this once /highway and /roll exist. Prefetching a page
                // that is not built yet logs a 404 in the console (Lighthouse best practices).
                prefetch={false}
                aria-current={current ? "page" : undefined}
                className="flex min-h-11 items-center rounded-sm px-3 font-semibold underline-offset-8 hover:underline aria-[current=page]:underline aria-[current=page]:decoration-milestone aria-[current=page]:decoration-4"
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
