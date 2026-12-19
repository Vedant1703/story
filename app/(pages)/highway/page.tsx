import type { Metadata } from "next";
import { highway, projects } from "#content";
import { Button } from "@/src/components/Button";
import { pageMetadata } from "@/src/lib/siteMetadata";
import { formatPeriod } from "@/src/lib/formatPeriod";

// /highway (FR-G1, T0.6): the recruiter view. Static HTML, no WebGL, no client code of its own:
// summary, top projects, achievements, leadership, skills, education and contact, readable in
// under two minutes and printable on two pages (print: variants trim it for paper).
export const metadata: Metadata = pageMetadata({
  title: highway.title,
  description: highway.description,
  path: "/highway",
});

const SECTION = "mt-10 print:mt-4 print:break-inside-avoid-page";
const H2 = "text-h2 font-semibold print:text-[13pt]";

export default function HighwayPage() {
  const work = highway.work.projects.map(({ slug, points }) => {
    const project = projects.find((p) => p.slug === slug);
    if (!project) throw new Error(`highway.yaml: unknown project "${slug}"`);
    return { ...project, points };
  });
  const { contact } = highway;

  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto w-full max-w-3xl px-5 py-10 text-ink outline-none print:max-w-none print:p-0 print:text-[9.5pt] print:leading-snug"
    >
      <p className="font-hud text-kicker font-semibold tracking-wide text-ink-soft print:hidden">
        {highway.kicker}
      </p>
      <h1 className="mt-1 text-h1 font-bold print:text-[20pt]">{highway.name}</h1>
      <p className="mt-1 text-h3 font-semibold text-ink-soft print:text-[11pt]">{highway.role}</p>
      <p className="mt-4 text-body print:mt-2 print:text-[9.5pt]">{highway.summary}</p>

      <section aria-labelledby="contact" className="mt-6 print:mt-2">
        <h2 id="contact" className="sr-only">
          {contact.heading}
        </h2>
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {contact.resume && (
            <li className="print:hidden">
              <Button href={contact.resume.href}>{contact.resume.label}</Button>
            </li>
          )}
          {contact.links.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="flex min-h-11 items-center rounded-sm font-semibold underline underline-offset-4 print:min-h-0 print:no-underline"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section id="work" aria-labelledby="work-heading" className="mt-10 scroll-mt-4 print:mt-4">
        <h2 id="work-heading" className={H2}>
          {highway.work.heading}
        </h2>
        <ul className="mt-4 grid gap-6 print:mt-2 print:gap-2.5">
          {work.map((project) => (
            <li key={project.slug} className="print:break-inside-avoid">
              <article aria-labelledby={`project-${project.slug}`}>
                <h3
                  id={`project-${project.slug}`}
                  className="flex flex-wrap items-baseline gap-x-3 text-h3 font-semibold print:text-[11pt]"
                >
                  {project.title}
                  {project.period && (
                    <span className="font-hud text-kicker font-semibold text-ink-soft print:text-[8.5pt]">
                      {formatPeriod(project.period)}
                    </span>
                  )}
                </h3>
                <p className="mt-1 text-body print:mt-0 print:text-[9.5pt]">{project.summary}</p>
                {project.points.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-body print:mt-0.5 print:space-y-0 print:text-[9.5pt]">
                    {project.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                )}
                <p className="mt-2 font-hud text-small text-ink-soft print:mt-0.5 print:text-[8.5pt]">
                  {project.stack.filter((t) => !t.includes("TODO(content)")).join(" · ")}
                </p>
                {project.links.length > 0 && (
                  <ul className="mt-1 flex flex-wrap gap-x-4">
                    {project.links.map((link) => (
                      <li key={link.href}>
                        <a
                          href={link.href}
                          className="flex min-h-11 items-center rounded-sm font-semibold underline underline-offset-4 print:min-h-0 print:font-normal"
                        >
                          {link.label}
                          <span className="sr-only">: {project.title}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            </li>
          ))}
        </ul>
      </section>

      {[highway.achievements, highway.leadership, highway.education].map((block, i) => {
        const id = ["achievements", "leadership", "education"][i]!;
        return (
          <section key={id} aria-labelledby={id} className={SECTION}>
            <h2 id={id} className={H2}>
              {block.heading}
            </h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-body print:mt-1 print:space-y-0 print:text-[9.5pt]">
              {block.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        );
      })}

      <section aria-labelledby="skills" className={SECTION}>
        <h2 id="skills" className={H2}>
          {highway.skills.heading}
        </h2>
        <dl className="mt-3 grid gap-x-4 gap-y-1 text-body sm:grid-cols-[auto_1fr] print:mt-1 print:grid-cols-[auto_1fr] print:text-[9.5pt]">
          {highway.skills.groups.map((group) => (
            <div key={group.label} className="contents">
              <dt className="font-semibold">{group.label}</dt>
              <dd className="mb-2 sm:mb-0 print:mb-0">{group.items.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="mt-12 print:hidden">
        <Button href={highway.driveLink.href} variant="secondary">
          {highway.driveLink.label}
        </Button>
      </p>
    </main>
  );
}
