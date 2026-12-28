import { css } from "@kirana-style/core"

import { buttonVariants } from "@/components/ui/button"
import {
  fontSize,
  fontWeight,
  letterSpacing,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { theme } from "@/lib/kirana/tokens"

import { SiteLink } from "./site-link"
import { SitePage } from "./site-parts"

const styles = {
  text: css({
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    gap: space[3],
    paddingBlock: space[24],
  }),
  title: css({
    fontSize: fontSize["3xl"],
    lineHeight: lineHeight["3xl"],
    fontWeight: fontWeight.semibold,
    letterSpacing: letterSpacing.tight,
  }),
  note: css({
    maxWidth: "34rem",
    marginBlockEnd: space[3],
    color: theme.mutedForeground,
  }),
  // As tall as a finger needs, where the pointer is one.
  back: css({ minHeight: { "@media (pointer: coarse)": "2.75rem" } }),
}

/** The page for an address nothing is at. */
export function NotFound() {
  return (
    <SitePage>
      <div sx={styles.text}>
        <h1 sx={styles.title}>Page not found</h1>
        <p sx={styles.note}>
          Nothing is at this address. The page may have moved, or the link may
          have a mistake in it.
        </p>
        <SiteLink
          href="/docs"
          sx={[buttonVariants({ variant: "outline" }), styles.back]}
        >
          Go to the docs
        </SiteLink>
      </div>
    </SitePage>
  )
}
