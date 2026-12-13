// The postcard contact form's rules (FR-K1): one Zod schema shared by the form (client) and, from
// T6.6, the /api/contact handler (server), so both reject exactly the same input. The form
// imports this module only when someone presses send, so Zod (~17 kB gzip) never counts against
// first-load JS. Error messages come from content (CLAUDE.md rule 6).
import * as z from "zod/mini";
import { POSTCARD_LIMITS, type PostcardField } from "./postcardLimits";

export { POSTCARD_FIELDS, POSTCARD_LIMITS, type PostcardField } from "./postcardLimits";

export interface PostcardMessages {
  name: string;
  email: string;
  message: string;
}

export interface PostcardInput {
  name: string;
  email: string;
  message: string;
  /** Honeypot (FR-K2): hidden from people, so anything in it came from a bot. */
  website?: string;
}

/** Fills `{key}` placeholders in a content string ("up to {max} characters"). */
export function fillCopy(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

export function createPostcardSchema(messages: PostcardMessages) {
  const messageError = fillCopy(messages.message, {
    max: POSTCARD_LIMITS.message.toLocaleString("en-GB"),
  });
  return z.object({
    name: z
      .string()
      .check(
        z.trim(),
        z.minLength(1, messages.name),
        z.maxLength(POSTCARD_LIMITS.name, messages.name),
      ),
    email: z
      .string()
      .check(z.trim(), z.maxLength(POSTCARD_LIMITS.email, messages.email), z.email(messages.email)),
    message: z
      .string()
      .check(
        z.trim(),
        z.minLength(1, messageError),
        z.maxLength(POSTCARD_LIMITS.message, messageError),
      ),
  });
}

export type PostcardResult =
  | { ok: true; data: { name: string; email: string; message: string } }
  | { ok: false; spam: true }
  | { ok: false; spam: false; errors: Partial<Record<PostcardField, string>> };

/** Checks a postcard: trimmed data, or the first error per field (in form order), or spam. */
export function validatePostcard(input: PostcardInput, messages: PostcardMessages): PostcardResult {
  if (input.website && input.website.trim() !== "") return { ok: false, spam: true };
  const result = z.safeParse(createPostcardSchema(messages), {
    name: input.name,
    email: input.email,
    message: input.message,
  });
  if (result.success) return { ok: true, data: result.data };
  const errors: Partial<Record<PostcardField, string>> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as PostcardField;
    errors[field] ??= issue.message;
  }
  return { ok: false, spam: false, errors };
}
