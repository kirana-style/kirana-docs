import type { ReactNode } from "react"
import { HeadContent, Scripts, createRootRoute } from "@tanstack/react-router"
import { css, props as styleProps } from "@kirana-style/core"
import { readThemeMode } from "@kirana-docs/react/tanstack-start"
import {
  ThemeColorMeta,
  ThemeProvider,
  modeScript,
  useTheme,
} from "@kirana-docs/react/theme"
import type { ThemeMode } from "@kirana-docs/react/theme"

import kiranaCss from "@kirana-style/core/stylesheet.css?url"
import fontsCss from "@/theme/fonts.css?url"
import resetCss from "@/theme/reset.css?url"
import { THEME_COOKIE } from "@/site.ts"
import { scheme, schemes } from "@/theme/mode.tsx"
import { face, tone } from "@/theme/tokens.ts"

const styles = {
  // The scheme is the mode's to give (`schemes`): every colour is a `light-dark()` pair.
  html: css({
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
  // The saved colour mode, before the document renders: the Worker writes `<html>` in it.
  beforeLoad: () => ({ mode: readThemeMode(THEME_COOKIE) }),
  shellComponent: Shell,
  notFoundComponent: Missing,
})

function Shell({ children }: { children: ReactNode }) {
  const { mode } = Route.useRouteContext()
  return (
    <ThemeProvider defaultMode={mode} cookie={THEME_COOKIE}>
      <Document>{children}</Document>
    </ThemeProvider>
  )
}

/** `<html>`'s classes in a mode: the page's ground and type, its scheme, and the mode's anchor. */
function documentProps(mode: ThemeMode) {
  return styleProps(styles.html, schemes[mode], scheme.anchor)
}

/** Puts the saved mode on `<html>` before the first paint, in the classes the document renders. */
const MODE_SCRIPT = modeScript(
  (mode) => documentProps(mode).className ?? "",
  THEME_COOKIE
)

function Document({ children }: { children: ReactNode }) {
  const { mode } = useTheme()
  return (
    // A page written at build time is in the system mode; MODE_SCRIPT puts the saved one on
    // `<html>` before React has it, and React keeps the attributes it finds.
    <html
      lang="en"
      data-mode={mode}
      {...documentProps(mode)}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: MODE_SCRIPT }} />
        <HeadContent />
        <ThemeColorMeta light="#fdfdfe" dark="#0b0c0e" />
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
