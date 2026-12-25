import type { ReactNode } from "react"
import { HeadContent, Scripts, createRootRoute } from "@tanstack/react-router"
import { css } from "@kirana-style/core"

import kiranaCss from "@kirana-style/core/stylesheet.css?url"
import fontsCss from "@/theme/fonts.css?url"
import resetCss from "@/theme/reset.css?url"
import { face, tone } from "@/theme/tokens.ts"

const styles = {
  // Both schemes, following the reader's system: every colour is a `light-dark()` pair.
  html: css({
    colorScheme: "light dark",
    backgroundColor: tone.paper,
    color: tone.ink,
    fontFamily: face.sans,
    textSizeAdjust: "100%",
  }),
  body: css({ WebkitFontSmoothing: "antialiased" }),
  missing: css({
    minHeight: "100dvh",
    display: "grid",
    placeContent: "center",
    gap: "0.5rem",
    paddingInline: "1.5rem",
    textAlign: "center",
  }),
  missingTitle: css({
    fontSize: "1.5rem",
    fontWeight: 500,
    letterSpacing: "-0.02em",
  }),
  link: css({
    color: tone.blue,
    textDecorationLine: { base: "none", ":hover": "underline" },
    textUnderlineOffset: "0.2em",
    borderRadius: "4px",
    outlineStyle: { base: "none", ":focus-visible": "solid" },
    outlineWidth: "2px",
    outlineColor: tone.blue,
    outlineOffset: "3px",
  }),
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      // For an address nothing lives at; a page says more of itself.
      { title: "Kirana Docs" },
    ],
    links: [
      // The brand's petal K, as the family's other sites serve it.
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "stylesheet", href: fontsCss },
      { rel: "stylesheet", href: resetCss },
      { rel: "stylesheet", href: kiranaCss },
    ],
  }),
  shellComponent: Document,
  notFoundComponent: Missing,
})

function Document({ children }: { children: ReactNode }) {
  return (
    <html lang="en" sx={styles.html}>
      <head>
        <HeadContent />
      </head>
      <body sx={styles.body}>
        {children}
        <Scripts />
      </body>
    </html>
  )
}

function Missing() {
  return (
    <main sx={styles.missing}>
      <h1 sx={styles.missingTitle}>Nothing lives at this address.</h1>
      <p>
        <a href="/" sx={styles.link}>
          Back to Kirana Docs
        </a>
      </p>
    </main>
  )
}
