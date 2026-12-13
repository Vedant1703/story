// Button (T0.5): one look for actions. With `href` it is a link (next/link for site pages, a
// plain <a> for external and mailto: links); without, a real <button>. Both are reachable by
// Tab, show the global focus ring and are at least 44 px tall (WCAG 2.5.8 asks for 24).
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary";

const BASE =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 py-2 font-semibold " +
  "transition-colors disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:opacity-60";
const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-asphalt text-paper hover:bg-ink",
  secondary: "bg-paper text-ink ring-2 ring-ink ring-inset hover:bg-ink/10",
};

export function buttonClass(variant: ButtonVariant = "primary", className = ""): string {
  return `${BASE} ${VARIANTS[variant]} ${className}`.trim();
}

interface Common {
  variant?: ButtonVariant;
  className?: string;
  children: ReactNode;
}

type AsLink = Common & { href: string };
type AsButton = Common &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & { href?: undefined };

export function Button(props: AsLink | AsButton) {
  if (props.href !== undefined) {
    const { href, variant, className, children } = props;
    const cls = buttonClass(variant, className);
    // Site pages go through next/link (prefetch, client navigation); the rest are plain links.
    return href.startsWith("/") ? (
      <Link href={href} className={cls}>
        {children}
      </Link>
    ) : (
      <a href={href} className={cls}>
        {children}
      </a>
    );
  }
  const { variant, className, children, type = "button", ...rest } = props;
  return (
    <button type={type} className={buttonClass(variant, className)} {...rest}>
      {children}
    </button>
  );
}
