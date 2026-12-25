import { defineTokens } from "@kirana-style/core"

/**
 * The page's colours, the family's: white and ink in a cool neutral, and one blue for a link.
 * Every colour is a `light-dark()` pair, following the reader's scheme.
 */
export const tone = defineTokens(
  "tone",
  {
    paper: "light-dark(oklch(0.995 0.001 270), oklch(0.155 0.004 270))",
    ink: "light-dark(oklch(0.19 0.006 270), oklch(0.96 0.002 270))",
    quiet: "light-dark(oklch(0.47 0.006 270), oklch(0.72 0.006 270))",
    line: "light-dark(oklch(0.19 0.006 270 / 0.09), oklch(1 0 0 / 0.1))",
    /** The one colour on the page: a link. */
    blue: "light-dark(oklch(0.52 0.21 268), oklch(0.76 0.13 266))",
  },
  { variable: true }
)

export const face = defineTokens("face", {
  /** Headlines, text and interface. */
  sans: '"Geist Variable", ui-sans-serif, system-ui, sans-serif',
  /** Code, figures and small capital labels. */
  mono: '"JetBrains Mono Variable", ui-monospace, SFMono-Regular, Menlo, monospace',
  /** Oxanium, a squared sans kept for the name beside the mark alone. */
  wordmark: '"Oxanium Variable", ui-sans-serif, system-ui, sans-serif',
})
