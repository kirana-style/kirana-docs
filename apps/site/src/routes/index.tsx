import { createFileRoute } from "@tanstack/react-router"
import { css } from "@kirana-style/core"

import { KiranaMark, Wordmark } from "@/brand/brand.tsx"
import { DESCRIPTION, SITE, SOURCE, TITLE } from "@/site.ts"
import { ModeToggle } from "@/theme/mode.tsx"
import { face, tone } from "@/theme/tokens.ts"

const WIDE = "@media (width >= 48rem)"

const styles = {
  page: css({
    minHeight: "100dvh",
    display: "grid",
    gridTemplateRows: "auto 1fr auto",
    paddingInline: { base: "1.5rem", [WIDE]: "4rem" },
  }),
  header: css({
    display: "flex",
    alignItems: "center",
    paddingBlock: { base: "1.25rem", [WIDE]: "1.75rem" },
  }),
  home: css({
    display: "inline-flex",
    alignItems: "center",
    gap: "0.625rem",
    // A target a finger can hit, without moving the mark off the page's edge.
    minHeight: "2.75rem",
    textDecorationLine: "none",
    borderRadius: "6px",
    outlineStyle: { base: "none", ":focus-visible": "solid" },
    outlineWidth: "2px",
    outlineColor: tone.blue,
    outlineOffset: "4px",
  }),
  main: css({
    alignSelf: "center",
    paddingBlock: { base: "3rem", [WIDE]: "5rem" },
  }),
  // A page's name: mono capitals, as every page of the family names itself.
  label: css({
    fontFamily: face.mono,
    fontSize: "0.6875rem",
    lineHeight: 1.45,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    color: tone.quiet,
  }),
  // The one place the page shows its type: a medium weight, tightened as it grows.
  headline: css({
    marginBlockStart: "1.25rem",
    fontSize: "clamp(2.125rem, 1.4rem + 3.6vw, 3.5rem)",
    lineHeight: 1.06,
    letterSpacing: "-0.038em",
    fontWeight: 500,
    textWrap: "balance",
  }),
  // The second sentence in grey, on a line of its own.
  second: css({ display: "block", color: tone.quiet }),
  lede: css({
    marginBlockStart: "1.75rem",
    maxWidth: "40rem",
    fontSize: "1.0625rem",
    lineHeight: 1.6,
    color: tone.quiet,
    textWrap: "pretty",
  }),
  status: css({
    marginBlockStart: "1rem",
    maxWidth: "40rem",
    fontSize: "1.0625rem",
    lineHeight: 1.6,
    color: tone.ink,
  }),
  links: css({
    marginBlockStart: "2rem",
    display: "flex",
    flexWrap: "wrap",
    columnGap: "1.75rem",
    rowGap: "0.25rem",
    padding: 0,
    listStyleType: "none",
  }),
  link: css({
    display: "inline-flex",
    alignItems: "center",
    minHeight: "2.75rem",
    fontSize: "1rem",
    fontWeight: 500,
    color: tone.blue,
    textDecorationLine: { base: "none", ":hover": "underline" },
    textUnderlineOffset: "0.25em",
    borderRadius: "4px",
    outlineStyle: { base: "none", ":focus-visible": "solid" },
    outlineWidth: "2px",
    outlineColor: tone.blue,
    outlineOffset: "2px",
  }),
  // The licence at one end and the theme at the other. On a narrow screen the theme is under it
  // in every mode: side by side, a longer mode's name would move it down a line.
  footer: css({
    display: "flex",
    flexDirection: { base: "column", [WIDE]: "row" },
    alignItems: { base: "flex-start", [WIDE]: "center" },
    justifyContent: "space-between",
    columnGap: "1.5rem",
    paddingBlock: "0.625rem",
    borderBlockStartWidth: "1px",
    borderBlockStartStyle: "solid",
    borderBlockStartColor: tone.line,
    fontFamily: face.mono,
    fontSize: "0.6875rem",
    lineHeight: 1.45,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    color: tone.quiet,
  }),
  // As tall as the control beside it, so the two share a line's middle.
  licence: css({
    display: "flex",
    alignItems: "center",
    minHeight: "2.75rem",
  }),
}

/** Where a reader can go from here. Each is a real address. */
const LINKS = [
  { href: SOURCE, label: "The source on GitHub" },
  { href: "https://kirana.style", label: "Kirana, the compiler" },
  { href: "https://ui.kirana.style", label: "Kirana UI, the components" },
]

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:site_name", content: "Kirana Docs" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: `${SITE}/` },
    ],
    links: [{ rel: "canonical", href: `${SITE}/` }],
  }),
  component: Home,
})

function Home() {
  return (
    <div sx={styles.page}>
      <header sx={styles.header}>
        <a href="/" sx={styles.home} aria-label="Kirana Docs">
          <KiranaMark />
          <Wordmark />
        </a>
      </header>
      <main sx={styles.main}>
        <p sx={styles.label}>Documentation framework</p>
        <h1 sx={styles.headline}>
          Plain Markdown in.{" "}
          <span sx={styles.second}>A site for people and agents out.</span>
        </h1>
        <p sx={styles.lede}>
          Kirana Docs is a documentation framework for React, styled with
          Kirana. It is the engine under kirana.style and ui.kirana.style, being
          made into something anyone can build their documentation on.
        </p>
        <p sx={styles.status}>
          The engine and the React behaviour are its packages, and the frame is
          in its registry. The command is being built in the open.
        </p>
        <ul sx={styles.links}>
          {LINKS.map(({ href, label }) => (
            <li key={href}>
              <a href={href} sx={styles.link}>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </main>
      <footer sx={styles.footer}>
        <p sx={styles.licence}>MIT licence. The Kirana authors.</p>
        <ModeToggle />
      </footer>
    </div>
  )
}
