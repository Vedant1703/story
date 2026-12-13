"use client";

// The postcard form (T0.5, FR-K1/K3), rendered by Postcard with its copy as props (client code
// never imports #content, which would ship the whole content set to the browser). The message is
// on the left, the sender on the right under a stamp. On send it checks the fields with the
// shared Zod schema (src/lib/postcard.ts, loaded only then, so Zod stays out of first-load JS),
// shows each error next to its field and moves focus to the first one.
// Sending arrives with /api/contact in T6.6. Until then the default `send` reports a failure,
// and the failure message gives the email address, so a visitor is never stuck.
import type { Site } from "#content";
import { useId, useRef, useState, type FormEvent } from "react";
import { POSTCARD_LIMITS, type PostcardField } from "@/src/lib/postcardLimits";
import { Button } from "./Button";

export type PostcardData = { name: string; email: string; message: string };
/** Field order on the card (message left, sender right): focus goes to the first error. */
const ON_SCREEN_ORDER: readonly PostcardField[] = ["message", "name", "email"];
type Status = "idle" | "sending" | "sent" | "failed";

/** Placeholder until T6.6 posts to /api/contact. */
async function notConnectedYet(): Promise<boolean> {
  return false;
}

const FIELD_CLASS =
  "mt-1 block w-full rounded-md border-2 border-ink/30 bg-white/70 px-3 py-2 text-body text-ink " +
  "aria-invalid:border-error";

export interface PostcardFormProps {
  copy: Site["postcard"];
  /** Shown (as a mailto link) when sending fails. */
  email: string;
  recipient: string;
  send?: (data: PostcardData) => Promise<boolean>;
  headingLevel?: 2 | 3 | 4;
}

export function PostcardForm({
  copy,
  email,
  recipient,
  send = notConnectedYet,
  headingLevel = 2,
}: PostcardFormProps) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Partial<Record<PostcardField, string>>>({});
  const [status, setStatus] = useState<Status>("idle");
  const Heading = `h${headingLevel}` as const;
  const fieldId = (f: string) => `${id}-${f}`;
  const errorId = (f: string) => `${id}-${f}-error`;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    const form = new FormData(event.currentTarget);
    const read = (k: string) => String(form.get(k) ?? "");
    const { validatePostcard } = await import("@/src/lib/postcard");
    const result = validatePostcard(
      {
        name: read("name"),
        email: read("email"),
        message: read("message"),
        website: read("website"),
      },
      copy.errors,
    );
    if (!result.ok && !result.spam) {
      setErrors(result.errors);
      setStatus("idle");
      const first = ON_SCREEN_ORDER.find((f) => result.errors[f]);
      if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setErrors({});
    // A bot that filled the honeypot is told it worked, and nothing is sent.
    if (!result.ok) return setStatus("sent");
    setStatus("sending");
    const ok = await send(result.data).catch(() => false);
    setStatus(ok ? "sent" : "failed");
  }

  const describedBy = (f: PostcardField) => (errors[f] ? errorId(f) : undefined);
  const errorText = (f: PostcardField) =>
    errors[f] ? (
      <p id={errorId(f)} className="mt-1 text-small font-semibold text-error">
        {errors[f]}
      </p>
    ) : null;

  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="rounded-lg bg-paper p-5 text-ink shadow-lg ring-1 ring-ink/10 sm:p-7"
    >
      <Heading id={`${id}-heading`} className="text-h2 font-semibold">
        {copy.heading}
      </Heading>
      <p className="mt-1 text-body text-ink-soft">{copy.intro}</p>

      <form ref={formRef} noValidate onSubmit={onSubmit} className="mt-5">
        <div className="grid gap-5 sm:grid-cols-[3fr_2fr] sm:gap-7">
          <div>
            <label htmlFor={fieldId("message")} className="font-semibold">
              {copy.message}
            </label>
            <textarea
              id={fieldId("message")}
              name="message"
              rows={7}
              required
              maxLength={POSTCARD_LIMITS.message}
              aria-invalid={errors.message ? true : undefined}
              aria-describedby={describedBy("message")}
              className={`${FIELD_CLASS} resize-y`}
            />
            {errorText("message")}
          </div>

          <div className="flex flex-col gap-4 sm:border-l-2 sm:border-dashed sm:border-ink/20 sm:pl-7">
            {/* The stamp is decoration only. */}
            <div
              aria-hidden="true"
              className="ml-auto h-16 w-14 rounded-sm border-4 border-dotted border-paper bg-milestone ring-1 ring-ink/30"
            />
            <p className="font-hud text-kicker font-semibold tracking-wide text-ink-soft">
              {copy.to} {recipient}
            </p>
            <div>
              <label htmlFor={fieldId("name")} className="font-semibold">
                {copy.name}
              </label>
              <input
                id={fieldId("name")}
                name="name"
                type="text"
                autoComplete="name"
                required
                maxLength={POSTCARD_LIMITS.name}
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={describedBy("name")}
                className={FIELD_CLASS}
              />
              {errorText("name")}
            </div>
            <div>
              <label htmlFor={fieldId("email")} className="font-semibold">
                {copy.email}
              </label>
              <input
                id={fieldId("email")}
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={POSTCARD_LIMITS.email}
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={describedBy("email")}
                className={FIELD_CLASS}
              />
              {errorText("email")}
            </div>
            {/* Honeypot (FR-K2): off-screen and out of the tab order; people never fill it. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor={fieldId("website")}>Website</label>
              <input
                id={fieldId("website")}
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Button type="submit" aria-disabled={status === "sending" ? true : undefined}>
            {status === "sending" ? copy.sending : copy.send}
          </Button>
          <p role="status" className="text-body font-semibold">
            {status === "sent" && copy.sent}
            {status === "failed" && renderFailed(copy.failed, email)}
          </p>
        </div>
      </form>
    </section>
  );
}

/** The failure message with its email address as a mailto link. */
function renderFailed(template: string, email: string) {
  const [before, after = ""] = template.split("{email}");
  return (
    <>
      {before}
      <a href={`mailto:${email}`} className="underline underline-offset-4">
        {email}
      </a>
      {after}
    </>
  );
}
