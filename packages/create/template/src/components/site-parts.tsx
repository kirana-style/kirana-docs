/**
 * What the home page, the docs and the not-found page share: the site's name, the bar's links and
 * the line at the end.
 */
import type { ReactNode } from "react"
import { css } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"

import { BAR } from "@/components/docs/chrome"
import { Search } from "@/components/docs/search"
import { ThemeMenu } from "@/components/docs/theme-menu"
import {
  breakpoint,
  fontSize,
  fontWeight,
  letterSpacing,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { radius, theme } from "@/lib/kirana/tokens"

import { site } from "../../site.config.ts"
import { SiteLink } from "./site-link"

/** A finger's target, where the pointer is one. */
const COARSE = "@media (pointer: coarse)"

const focus = css({
  borderRadius: radius.sm,
  outlineStyle: { base: "none", ":focus-visible": "solid" },
  outlineWidth: "2px",
  outlineColor: theme.ring,
  outlineOffset: "3px",
})

const styles = {
  name: css({
    display: "inline-flex",
    alignItems: "center",
    minHeight: { [COARSE]: "2.75rem" },
    fontSize: fontSize.base,
    lineHeight: lineHeight.base,
    fontWeight: fontWeight.semibold,
    letterSpacing: letterSpacing.tight,
    color: theme.foreground,
    textDecorationLine: "none",
    whiteSpace: "nowrap",
  }),
  page: css({
    minHeight: "100dvh",
    display: "flex",
    flexDirection: "column",
    backgroundColor: theme.background,
  }),
  column: css({
    width: "100%",
    maxWidth: "68rem",
    marginInline: "auto",
    paddingInline: { base: space[5], [breakpoint.md]: space[8] },
  }),
  bar: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space[4],
    height: BAR,
  }),
  end: css({
    display: "flex",
    alignItems: "center",
    gap: { base: space[1], [breakpoint.sm]: space[2] },
  }),
  links: css({
    display: { base: "none", [breakpoint.sm]: "flex" },
    alignItems: "center",
    gap: space[5],
    marginInlineEnd: space[2],
  }),
  link: css({
    display: "inline-flex",
    alignItems: "center",
    minHeight: { [COARSE]: "2.75rem" },
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: { base: theme.mutedForeground, ":hover": theme.foreground },
    textDecorationLine: "none",
  }),
  main: css({ flex: "1" }),
  footer: css({
    display: "flex",
    flexWrap: "wrap",
    columnGap: space[5],
    rowGap: space[1],
    paddingBlock: space[8],
  }),
}

/** The site's name, which leads home. */
export function SiteName() {
  return (
    <SiteLink href="/" sx={[focus, styles.name]}>
      {site.name}
    </SiteLink>
  )
}

/** A quiet line for the end of the sidebar and of a page. Delete what it draws to remove it. */
export function MadeWith({ sx }: { sx?: Sx }) {
  return (
    <SiteLink
      href="https://github.com/kirana-style/kirana-docs"
      sx={[focus, styles.link, sx]}
    >
      Made with Kirana Docs
    </SiteLink>
  )
}

function SiteLinks() {
  return site.links.map((link) => (
    <SiteLink key={link.href} href={link.href} sx={[focus, styles.link]}>
      {link.label}
    </SiteLink>
  ))
}

/** A page outside the docs: the bar, the page, and the line at the end. */
export function SitePage({ children }: { children: ReactNode }) {
  return (
    <div sx={styles.page}>
      <header sx={[styles.column, styles.bar]}>
        <SiteName />
        <div sx={styles.end}>
          <nav aria-label="Site" sx={styles.links}>
            <SiteLink href="/docs" sx={[focus, styles.link]}>
              Docs
            </SiteLink>
            <SiteLinks />
          </nav>
          <Search variant="icon" />
          <ThemeMenu />
        </div>
      </header>
      <main sx={[styles.column, styles.main]}>{children}</main>
      <footer sx={[styles.column, styles.footer]}>
        <SiteLinks />
        <MadeWith />
      </footer>
    </div>
  )
}
