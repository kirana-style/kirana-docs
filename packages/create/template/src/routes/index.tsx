import { css } from "@kirana-style/core"
import { createFileRoute } from "@tanstack/react-router"

import { SectionCards } from "@/components/docs/section-cards"
import { SiteLink } from "@/components/site-link"
import { SitePage } from "@/components/site-parts"
import { buttonVariants } from "@/components/ui/button"
import { NAV } from "@/generated/content.gen"
import {
  breakpoint,
  fontSize,
  fontWeight,
  letterSpacing,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { theme } from "@/lib/kirana/tokens"
import { pageHead } from "@/lib/page-head"

import { site } from "../../site.config.ts"

const styles = {
  opening: css({
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    gap: space[5],
    paddingBlockStart: { base: space[16], [breakpoint.md]: space[24] },
    paddingBlockEnd: { base: space[12], [breakpoint.md]: space[16] },
  }),
  title: css({
    overflowWrap: "anywhere",
    fontSize: { base: fontSize["4xl"], [breakpoint.md]: fontSize["6xl"] },
    lineHeight: { base: lineHeight["4xl"], [breakpoint.md]: "1.05" },
    fontWeight: fontWeight.semibold,
    letterSpacing: letterSpacing.tighter,
    textWrap: "balance",
  }),
  description: css({
    maxWidth: "38rem",
    marginBlockEnd: space[2],
    fontSize: { base: fontSize.lg, [breakpoint.md]: fontSize.xl },
    lineHeight: "1.5",
    color: theme.mutedForeground,
    textWrap: "pretty",
  }),
  // As tall as a finger needs, where the pointer is one.
  start: css({ minHeight: { "@media (pointer: coarse)": "2.75rem" } }),
  // A section's name beside its pages from `lg` up, over them below it.
  section: css({
    display: "grid",
    gridTemplateColumns: {
      base: "minmax(0, 1fr)",
      [breakpoint.lg]: "14rem minmax(0, 1fr)",
    },
    columnGap: space[8],
    borderBlockStartWidth: "1px",
    borderBlockStartColor: theme.border,
    paddingBlockStart: space[8],
    paddingBlockEnd: space[6],
  }),
  sectionName: css({
    fontSize: fontSize.lg,
    lineHeight: lineHeight.lg,
    fontWeight: fontWeight.medium,
    letterSpacing: letterSpacing.tight,
  }),
  cards: css({ marginBlock: { base: space[4], [breakpoint.lg]: "0" } }),
}

export const Route = createFileRoute("/")({
  head: () =>
    pageHead({
      title: site.name,
      description: site.description,
      path: "/",
    }),
  component: Home,
})

/** The home page: the site's name, and every section of the docs with its pages. */
function Home() {
  return (
    <SitePage>
      <div sx={styles.opening}>
        <h1 sx={styles.title}>{site.name}</h1>
        <p sx={styles.description}>{site.description}</p>
        <SiteLink
          href="/docs"
          sx={[buttonVariants({ size: "lg" }), styles.start]}
        >
          Read the docs
        </SiteLink>
      </div>
      {NAV.map((section) => (
        <section key={section.slug} sx={styles.section}>
          <h2 sx={styles.sectionName}>{section.label}</h2>
          <SectionCards section={section.slug} sx={styles.cards} />
        </section>
      ))}
    </SitePage>
  )
}
