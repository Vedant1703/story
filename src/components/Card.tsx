// Card (T0.5): the paper panel used for stop panels, fact cards and project lists. Text always
// sits on paper, never on the changing sky (CONCEPT §6). The heading level is the caller's call,
// so the page outline stays right wherever the card is used.
import type { HTMLAttributes, ReactNode } from "react";

type HeadingLevel = 1 | 2 | 3 | 4;

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  as?: "div" | "article" | "section" | "li";
  kicker?: ReactNode;
  title?: ReactNode;
  headingLevel?: HeadingLevel;
  headingId?: string;
  children?: ReactNode;
}

const HEADING_SIZE: Record<HeadingLevel, string> = {
  1: "text-h2",
  2: "text-h2",
  3: "text-h3",
  4: "text-h3",
};

export function Card({
  as: Tag = "div",
  kicker,
  title,
  headingLevel = 2,
  headingId,
  className = "",
  children,
  ...rest
}: CardProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <Tag className={`rounded-lg bg-paper p-5 text-ink shadow-lg ${className}`.trim()} {...rest}>
      {kicker && (
        <p className="font-hud text-kicker font-semibold tracking-wide text-ink-soft">{kicker}</p>
      )}
      {title && (
        <Heading
          id={headingId}
          className={`${kicker ? "mt-1" : ""} ${HEADING_SIZE[headingLevel]} font-semibold`.trim()}
        >
          {title}
        </Heading>
      )}
      {children}
    </Tag>
  );
}
