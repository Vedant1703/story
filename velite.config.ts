import { defineCollection, defineConfig, s } from "velite";
import { checkContent, findPlaceholders, STOP_IDS } from "./src/lib/contentRules";
import { createRoute } from "./src/lib/route";

// Schemas follow SRS 6.2. Messages are written for whoever edits content/, not for developers.

const unit = (field: string) =>
  s
    .number({ invalid_type_error: `${field} must be a number` })
    .min(0, `${field} must be between 0 and 1`)
    .max(1, `${field} must be between 0 and 1`);
const side = s.enum(["left", "right"], {
  errorMap: () => ({ message: 'side must be "left" or "right"' }),
});
const vec3 = s.tuple([s.number(), s.number(), s.number()], {
  invalid_type_error: "must be three numbers, e.g. [0, 4, -9]",
});
const href = s
  .string()
  .regex(/^(https:\/\/|mailto:|\/)/, "href must start with https://, mailto: or /");
// World footprint is about 1,200 x 1,200 m with a ~450 m mountain (SRS 4.1).
const worldPoint = s.tuple(
  [
    s.number().min(-600, "x must be within -600..600 m").max(600, "x must be within -600..600 m"),
    s
      .number()
      .min(0, "y (height) must be within 0..600 m")
      .max(600, "y (height) must be within 0..600 m"),
    s.number().min(-600, "z must be within -600..600 m").max(600, "z must be within -600..600 m"),
  ],
  { invalid_type_error: "at must be three numbers [x, y, z] in metres" },
);
const link = s.object({ label: s.string().min(1), href });
const id = s.string().regex(/^[a-z0-9-]+$/, "id must be lowercase letters, digits and dashes");

const site = defineCollection({
  name: "Site",
  pattern: "site.yaml",
  single: true,
  schema: s.object({
    name: s.string().min(1),
    title: s.string().min(1),
    description: s.string().min(1).max(160, "description must be 160 characters or fewer (SEO)"),
    url: s
      .string()
      .url()
      .regex(/^https:\/\/[^/]+$/, "url must be https://host with no path or trailing slash"),
    person: s.object({
      name: s.string().min(1),
      jobTitle: s.string().min(1),
      alumniOf: s.string().min(1),
    }),
    // Optional "work in progress" banner over the drive while the site is being built
    wipNote: s.string().min(1).optional(),
    contact: s.object({ email: s.string().email(), github: s.string().url() }),
    skipDrive: link,
    skipToContent: s.string().min(1),
    // Shared header and footer on secondary pages (FR-G6, T0.5)
    nav: s.object({ label: s.string().min(1), items: s.array(link).min(1) }),
    footer: s.object({
      label: s.string().min(1),
      note: s.string().min(1),
      backToRoad: link,
      links: s.array(link),
    }),
    // Postcard contact form copy (FR-K1, FR-K3). {email} and {max} are filled in.
    postcard: s.object({
      heading: s.string().min(1),
      intro: s.string().min(1),
      name: s.string().min(1),
      email: s.string().min(1),
      message: s.string().min(1),
      to: s.string().min(1),
      send: s.string().min(1),
      sending: s.string().min(1),
      sent: s.string().min(1),
      failed: s.string().includes("{email}", { message: "postcard.failed must name {email}" }),
      errors: s.object({
        name: s.string().min(1),
        email: s.string().min(1),
        message: s.string().min(1),
      }),
    }),
    // Stop panels: the region label and the live-region template (T1.5)
    drive: s.object({
      stopsLabel: s.string().min(1),
      announceStop: s.string().min(1),
    }),
  }),
});

const headed = <T extends Parameters<typeof s.object>[0]>(shape: T) =>
  s.object({ heading: s.string().min(1), ...shape });

const highway = defineCollection({
  name: "Highway",
  pattern: "highway.yaml",
  single: true,
  schema: s.object({
    title: s.string().min(1),
    description: s.string().min(1).max(160, "description must be 160 characters or fewer (SEO)"),
    kicker: s.string().min(1),
    name: s.string().min(1),
    role: s.string().min(1),
    summary: s.string().min(1).max(400, "summary must be 400 characters or fewer"),
    contact: headed({ links: s.array(link).min(1), resume: link.optional() }),
    work: headed({
      projects: s
        .array(s.object({ slug: s.string().min(1), points: s.array(s.string().min(1)).max(3) }))
        .min(1)
        .max(4, "the highway shows the top 4 projects (FR-G1)"),
    }),
    achievements: headed({ items: s.array(s.string().min(1)).min(1) }),
    leadership: headed({ items: s.array(s.string().min(1)) }),
    skills: headed({
      groups: s.array(s.object({ label: s.string().min(1), items: s.array(s.string().min(1)) })),
    }),
    education: headed({ items: s.array(s.string().min(1)).min(1) }),
    driveLink: link,
  }),
});

const route = defineCollection({
  name: "Route",
  pattern: "route.yaml",
  single: true,
  schema: s.object({
    points: s
      .array(
        s.object({
          id: s
            .string()
            .regex(/^[a-z0-9-]+$/, "point id must be lowercase letters, digits and dashes"),
          at: worldPoint,
        }),
      )
      .min(4, "the road needs at least 4 control points"),
  }),
});

const stops = defineCollection({
  name: "Stop",
  pattern: "stops.yaml",
  schema: s
    .object({
      id: s.enum(STOP_IDS, {
        errorMap: () => ({ message: `id must be one of: ${STOP_IDS.join(", ")}` }),
      }),
      index: s.number().int().min(0).max(8, "index must be 0-8"),
      anchor: s.string().min(1, "anchor must name a point id from route.yaml"),
      dwell: s.number().min(0).max(0.2, "dwell must be between 0 and 0.2 (about 0.06 is normal)"),
      timeOfDay: s.enum(["dawn", "noon", "golden", "night"], {
        errorMap: () => ({ message: "timeOfDay must be dawn, noon, golden or night" }),
      }),
      kicker: s.string().min(1),
      title: s.string().min(1),
      body: s.string().min(1),
      camera: s.object({ offset: vec3, lookAt: vec3 }),
      links: s.array(link).optional(),
      projectSlug: s.string().optional(),
    })
    // t (road fraction 0..1) is worked out from the anchor in `prepare`; declared here so the
    // generated Stop type has it (SRS 6.2).
    .transform((stop) => ({ ...stop, t: Number.NaN })),
});

const stones = defineCollection({
  name: "Stone",
  pattern: "stones.yaml",
  schema: s.object({
    id,
    t: unit("t"),
    side,
    label: s.string().min(1),
    distance: s.string().min(1),
    story: s.string().min(1),
    media: s.string().optional(),
  }),
});

const signs = defineCollection({
  name: "Sign",
  pattern: "signs.yaml",
  schema: s.object({
    id,
    t: unit("t"),
    side,
    text: s.string().min(1).max(60, "sign text must be 60 characters or fewer"),
  }),
});

const photos = defineCollection({
  name: "Photo",
  pattern: "photos.yaml",
  schema: s.object({
    id,
    src: s.string().regex(/^\/photos\//, "src must be a path under /photos/"),
    alt: s.string().min(1, "alt text is required for every photo"),
    caption: s.string().min(1),
    stopId: s.string().optional(),
  }),
});

const projects = defineCollection({
  name: "Project",
  pattern: "projects/*.mdx",
  schema: s
    .object({
      path: s.path(),
      title: s.string().min(1),
      summary: s.string().min(1).max(200, "summary must be 200 characters or fewer"),
      period: s
        .string()
        .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "period must look like 2026-11")
        .optional(),
      stack: s.array(s.string().min(1)).min(1, "list at least one technology in stack"),
      links: s.array(link).default([]),
      team: s.string().optional(),
      body: s.mdx(),
    })
    .transform(({ path, ...rest }) => ({ slug: path.replace(/^projects\//, ""), ...rest })),
});

export const collections = { site, highway, route, stops, stones, signs, photos, projects };

export function createContentConfig(root: string, output: string) {
  return defineConfig({
    root,
    // Strictness comes from the CLI: `velite build --strict` (package.json). The CLI always passes
    // strict=false without the flag, which overrides this config, so it is not set here.
    output: { data: output, assets: `${output}/static`, base: "/static/", clean: true },
    collections,
    prepare: (data) => {
      const problems = checkContent(data);
      if (problems.length > 0) {
        throw new Error(
          `Content check failed (${problems.length} problem${problems.length > 1 ? "s" : ""}):\n` +
            problems.map((p) => `  ✗ ${p}`).join("\n"),
        );
      }
      // Stop positions: the road fraction at each stop's anchor point.
      const road = createRoute(data.route.points.map((p) => p.at));
      const pointIndex = new Map(data.route.points.map((p, i) => [p.id, i]));
      for (const stop of data.stops) stop.t = road.tAtPoint(pointIndex.get(stop.anchor)!);

      const placeholders = findPlaceholders(data);
      if (placeholders.length > 0) {
        const list = placeholders.map((p) => `  • ${p}`).join("\n");
        if (process.env.CONTENT_STRICT === "1") {
          throw new Error(
            `CONTENT_STRICT=1 and ${placeholders.length} placeholders remain:\n${list}`,
          );
        }
        console.warn(`⚠ ${placeholders.length} TODO(content) placeholders remain:\n${list}`);
      }
    },
  });
}

export default createContentConfig("content", ".velite");
