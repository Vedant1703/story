import type { Metadata } from "next";
import { stops } from "#content";
import { Button } from "@/src/components/Button";
import { Card } from "@/src/components/Card";
import { Postcard } from "@/src/components/Postcard";
import { AA_LARGE_OR_UI, AA_TEXT, contrastRatio } from "@/src/lib/contrast";
import {
  SCENE_PALETTES,
  TIMES_OF_DAY,
  TYPE_SCALE,
  UI_COLORS,
  type UiColor,
} from "@/src/lib/designTokens";

// T0.3: a reference page for the design tokens (every colour and type size) and, since T0.5, the
// shared components, for building and reviewing. Not linked from the site and not indexed.
export const metadata: Metadata = {
  title: "Switchbacks — design tokens",
  robots: { index: false, follow: false },
};

/** Text colour that reads best on a swatch (ink, paper, black or white), with its ratio. */
function bestText(bg: string) {
  const candidates = [UI_COLORS.ink, UI_COLORS.paper, "#000000", "#FFFFFF"];
  return candidates
    .map((color) => ({ color, ratio: contrastRatio(bg, color) }))
    .reduce((best, next) => (next.ratio > best.ratio ? next : best));
}

function Swatch({ name, value }: { name: string; value: string }) {
  const text = bestText(value);
  return (
    <li
      className="flex h-28 flex-col justify-between rounded-lg p-3 ring-1 ring-ink/10"
      style={{ background: value, color: text.color }}
    >
      <span className="font-semibold">{name}</span>
      <span className="font-hud text-hud tabular-nums">
        {value} · {text.ratio.toFixed(1)}:1
      </span>
    </li>
  );
}

/** UI pairings the interface actually uses, with their WCAG AA result. */
const PAIRS: { fg: UiColor; bg: UiColor; use: string; min: number }[] = [
  { fg: "ink", bg: "paper", use: "Panel text", min: AA_TEXT },
  { fg: "ink-soft", bg: "paper", use: "Kickers, secondary text", min: AA_TEXT },
  { fg: "paper", bg: "asphalt", use: "Dashboard, buttons", min: AA_TEXT },
  { fg: "sign-text", bg: "sign", use: "Road signs", min: AA_TEXT },
  { fg: "milestone", bg: "asphalt", use: "Highlights on the dashboard", min: AA_LARGE_OR_UI },
  { fg: "ink", bg: "milestone", use: "Text on stone tops", min: AA_TEXT },
  { fg: "error", bg: "paper", use: "Form errors", min: AA_TEXT },
];

export default function TokensPage() {
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto w-full max-w-5xl bg-paper px-5 py-10 text-ink outline-none"
    >
      <h1 className="text-h1 font-bold">Design tokens</h1>
      <p className="mt-2 text-body text-ink-soft">
        docs/CONCEPT.md §6, from src/lib/designTokens.ts and src/styles/tokens.css.
      </p>

      <section aria-labelledby="ui-colours" className="mt-10">
        <h2 id="ui-colours" className="text-h2 font-semibold">
          UI colours
        </h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="ui-colours">
          {Object.entries(UI_COLORS).map(([name, value]) => (
            <Swatch key={name} name={name} value={value} />
          ))}
        </ul>

        <h3 className="mt-8 text-h3 font-semibold">Pairings (WCAG AA)</h3>
        <table className="mt-3 w-full text-left text-small">
          <thead>
            <tr className="border-b border-ink/20">
              <th className="py-2 pr-3">Sample</th>
              <th className="py-2 pr-3">Use</th>
              <th className="py-2 pr-3">Ratio</th>
              <th className="py-2">Needs</th>
            </tr>
          </thead>
          <tbody>
            {PAIRS.map(({ fg, bg, use, min }) => {
              const ratio = contrastRatio(UI_COLORS[fg], UI_COLORS[bg]);
              return (
                <tr key={`${fg}-${bg}`} className="border-b border-ink/10">
                  <td className="py-2 pr-3">
                    <span
                      className="inline-block rounded px-2 py-1 font-semibold"
                      style={{ color: UI_COLORS[fg], background: UI_COLORS[bg] }}
                    >
                      {fg} on {bg}
                    </span>
                  </td>
                  <td className="py-2 pr-3">{use}</td>
                  <td className="py-2 pr-3 font-hud tabular-nums">{ratio.toFixed(2)}:1</td>
                  <td className="py-2 font-hud tabular-nums">
                    {min}:1 {ratio >= min ? "✓" : "✗"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="scene-palettes" className="mt-12">
        <h2 id="scene-palettes" className="text-h2 font-semibold">
          Scene palettes
        </h2>
        {TIMES_OF_DAY.map((time) => {
          const p = SCENE_PALETTES[time];
          return (
            <div key={time} className="mt-6" data-testid={`palette-${time}`}>
              <h3 className="text-h3 font-semibold">{p.label}</h3>
              <div
                aria-hidden="true"
                className="mt-3 h-16 rounded-lg"
                style={{ background: `linear-gradient(${p.skyTop}, ${p.skyHorizon})` }}
              />
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
                <Swatch name="sky top" value={p.skyTop} />
                <Swatch name="horizon" value={p.skyHorizon} />
                <Swatch name="land 1" value={p.land[0]} />
                <Swatch name="land 2" value={p.land[1]} />
                <Swatch name="accent" value={p.accent} />
              </ul>
            </div>
          );
        })}
      </section>

      <section aria-labelledby="type-scale" className="mt-12">
        <h2 id="type-scale" className="text-h2 font-semibold">
          Type scale
        </h2>
        <p className="mt-2 text-small text-ink-soft">
          Fluid sizes between 360 px and 1280 px wide. Display: Bricolage Grotesque · body: Figtree
          · HUD and signs: Overpass.
        </p>
        <ul className="mt-6 space-y-6" data-testid="type-scale">
          {TYPE_SCALE.map((step) => (
            <li key={step.name} data-type-step={step.name}>
              <p className="font-hud text-hud text-ink-soft tabular-nums">
                text-{step.name} · {step.min}–{step.max} rem · line-height {step.lineHeight} · font-
                {step.family}
              </p>
              <p
                className="mt-1"
                style={{
                  fontSize: `var(--text-${step.name})`,
                  lineHeight: `var(--text-${step.name}--line-height)`,
                  fontFamily: `var(--font-${step.family})`,
                }}
              >
                {step.sample}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="components" className="mt-12" data-testid="components">
        <h2 id="components" className="text-h2 font-semibold">
          Components
        </h2>
        <p className="mt-2 text-body text-ink-soft">
          src/components: the header and footer frame this page; buttons, a card and the postcard
          follow.
        </p>

        <h3 className="mt-8 text-h3 font-semibold">Buttons</h3>
        <div className="mt-3 flex flex-wrap gap-3">
          <Button>Primary button</Button>
          <Button variant="secondary">Secondary button</Button>
          <Button href="/">Link as a button</Button>
          <Button disabled>Disabled</Button>
        </div>

        <h3 className="mt-8 text-h3 font-semibold">Card</h3>
        <Card
          className="mt-3 max-w-md"
          kicker={stops[2]!.kicker}
          title={stops[2]!.title}
          headingLevel={4}
        >
          <p className="mt-3 text-body">{stops[2]!.body}</p>
        </Card>

        <h3 className="mt-8 text-h3 font-semibold">Postcard</h3>
        <div className="mt-3">
          <Postcard headingLevel={4} />
        </div>
      </section>
    </main>
  );
}
