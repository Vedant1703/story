// The postcard's field names and length limits, without Zod, so the form can set maxLength in
// first-load JS while the schema (src/lib/postcard.ts) loads only when someone sends.
export const POSTCARD_LIMITS = { name: 80, email: 254, message: 2000 } as const;

export type PostcardField = "name" | "email" | "message";
export const POSTCARD_FIELDS: readonly PostcardField[] = ["name", "email", "message"];
