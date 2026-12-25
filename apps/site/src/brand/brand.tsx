/**
 * The name in the header, as the family's other sites set their own: the petal K in the brand's
 * blue beside the name in Oxanium, "kirana" semibold and the product's word after it, regular,
 * muted and a size smaller. The K is drawn as the favicon draws it: a gradient a part, cyan, blue
 * and indigo.
 */
import { useId } from "react"
import { css } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"

import { face, tone } from "@/theme/tokens.ts"
import { GRADIENTS, PARTS } from "./mark.ts"

const styles = {
  mark: css({
    display: "block",
    flexShrink: 0,
    height: "21px",
    width: "auto",
    overflow: "visible",
  }),
  wordmark: css({
    display: "inline-flex",
    alignItems: "baseline",
    gap: "0.18em",
    fontSize: "1.1875rem",
    lineHeight: 1,
    color: tone.ink,
    whiteSpace: "nowrap",
  }),
  name: css({
    fontFamily: face.wordmark,
    fontWeight: 600,
    letterSpacing: "-0.01em",
  }),
  product: css({
    fontFamily: face.wordmark,
    fontSize: "0.84em",
    fontWeight: 400,
    color: tone.quiet,
  }),
}

/** The petal K, 16 × 21.5, in the brand's blue: the same by day and by night. */
export function KiranaMark({ sx }: { sx?: Sx }) {
  const id = useId().replace(/:/g, "")
  return (
    <svg viewBox="0 0 16 21.5" sx={[styles.mark, sx]} aria-hidden="true">
      <defs>
        {PARTS.map(({ part }) => {
          const g = GRADIENTS[part]
          return (
            <linearGradient
              key={part}
              id={`${id}-${part}`}
              gradientUnits="userSpaceOnUse"
              x1={g.x1}
              y1={g.y1}
              x2={g.x2}
              y2={g.y2}
            >
              <stop offset={0} stopColor={g.from} />
              <stop offset={1} stopColor={g.to} />
            </linearGradient>
          )
        })}
      </defs>
      {PARTS.map(({ part, d }) =>
        part === "stem" ? (
          // The stem's hairline closes the seam where the arm meets it.
          <path
            key={part}
            d={d}
            fill={`url(#${id}-${part})`}
            stroke={`url(#${id}-${part})`}
            strokeWidth={0.2}
            strokeLinejoin="round"
          />
        ) : (
          <path key={part} d={d} fill={`url(#${id}-${part})`} />
        )
      )}
    </svg>
  )
}

export function Wordmark({ sx }: { sx?: Sx }) {
  return (
    <span sx={[styles.wordmark, sx]}>
      {/* The space reads the two words apart; flex layout does not draw it, the gap does. */}
      <span sx={styles.name}>kirana</span> <span sx={styles.product}>docs</span>
    </span>
  )
}
