import { site } from "#content";
import { describe, expect, it } from "vitest";
import { fillCopy, POSTCARD_LIMITS, validatePostcard } from "@/src/lib/postcard";

const messages = site.postcard.errors;
const valid = { name: "Asha", email: "asha@example.com", message: "Loved the drive." };

describe("validatePostcard", () => {
  it("accepts a filled postcard and trims it", () => {
    const result = validatePostcard(
      { name: "  Asha ", email: " asha@example.com ", message: " Hi! \n" },
      messages,
    );
    expect(result).toEqual({
      ok: true,
      data: { name: "Asha", email: "asha@example.com", message: "Hi!" },
    });
  });

  it("names each missing or bad field with its content message", () => {
    const result = validatePostcard({ name: "   ", email: "not-an-email", message: "" }, messages);
    expect(result.ok).toBe(false);
    if (result.ok || result.spam) throw new Error("expected field errors");
    expect(result.errors).toEqual({
      name: messages.name,
      email: messages.email,
      message: fillCopy(messages.message, { max: "2,000" }),
    });
  });

  it("enforces the length limits", () => {
    const tooLong = validatePostcard(
      {
        name: "a".repeat(POSTCARD_LIMITS.name + 1),
        email: valid.email,
        message: "m".repeat(POSTCARD_LIMITS.message + 1),
      },
      messages,
    );
    expect(tooLong.ok).toBe(false);
    if (tooLong.ok || tooLong.spam) throw new Error("expected field errors");
    expect(Object.keys(tooLong.errors).sort()).toEqual(["message", "name"]);
    const atLimit = validatePostcard(
      { ...valid, message: "m".repeat(POSTCARD_LIMITS.message) },
      messages,
    );
    expect(atLimit.ok).toBe(true);
  });

  it("treats a filled honeypot as spam, whatever else is in the form", () => {
    expect(validatePostcard({ ...valid, website: "https://spam.example" }, messages)).toEqual({
      ok: false,
      spam: true,
    });
    expect(validatePostcard({ ...valid, website: "" }, messages).ok).toBe(true);
  });
});

describe("postcard copy", () => {
  it("fills placeholders and leaves unknown ones alone", () => {
    expect(fillCopy("write to {email} {x}", { email: "a@b.c" })).toBe("write to a@b.c {x}");
  });

  it("the failure message names the real email address", () => {
    const text = fillCopy(site.postcard.failed, { email: site.contact.email });
    expect(text).toContain(site.contact.email);
    expect(text).not.toMatch(/\{\w+\}/);
  });
});
