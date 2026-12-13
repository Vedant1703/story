// Skip link (NFR-A3): the first focusable element on a page. Hidden until it gets keyboard focus
// (not-sr-only resets padding, so the padding is set on focus),
// then shown as a paper chip at the top left, above the drive.
export function SkipLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      className="sr-only rounded-md bg-paper font-semibold text-ink shadow-lg focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2"
    >
      {children}
    </a>
  );
}
