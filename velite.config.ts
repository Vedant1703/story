import { defineCollection, defineConfig, s } from "velite";
import { checkContent, findPlaceholders, STOP_IDS } from "./src/lib/contentRules";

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
    status: s.string().min(1),
  }),
});

const stops = defineCollection({
  name: "Stop",
  pattern: "stops.yaml",
  schema: s.object({
    id: s.enum(STOP_IDS, {
      errorMap: () => ({ message: `id must be one of: ${STOP_IDS.join(", ")}` }),
    }),
    index: s.number().int().min(0).max(8, "index must be 0-8"),
    t: unit("t"),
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
  }),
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

export const collections = { site, stops, stones, signs, photos, projects };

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
