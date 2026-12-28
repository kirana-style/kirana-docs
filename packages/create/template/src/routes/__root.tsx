import type { ReactNode } from "react"
import { readThemeMode } from "@kirana-docs/react/tanstack-start"
import {
  ThemeColorMeta,
  ThemeProvider,
  modeScript,
  useTheme,
} from "@kirana-docs/react/theme"
import { css, props as styleProps } from "@kirana-style/core"
import { HeadContent, Scripts, createRootRoute } from "@tanstack/react-router"

import kiranaCss from "@kirana-style/core/stylesheet.css?url"
import siteCss from "@/styles/site.css?url"
import { NotFound } from "@/components/not-found"
import { SiteProvider } from "@/components/site-provider"
import { htmlStyles } from "@/lib/kirana/document"

import { site } from "../../site.config.ts"

/** The cookie that keeps a reader's choice of light or dark. */
const THEME_COOKIE = "theme"

const styles = {
  body: css({ WebkitFontSmoothing: "antialiased" }),
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      // For an address nothing is at; every page gives its own.
      { title: site.name },
    ],
    links: [
      // First: it declares the order of the layers the next one writes in.
      { rel: "stylesheet", href: kiranaCss },
      { rel: "stylesheet", href: siteCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  beforeLoad: () => ({ mode: readThemeMode(THEME_COOKIE) }),
  shellComponent: Shell,
  notFoundComponent: NotFound,
})

function Shell({ children }: { children: ReactNode }) {
  const { mode } = Route.useRouteContext()
  return (
    <ThemeProvider defaultMode={mode} cookie={THEME_COOKIE}>
      <Document>{children}</Document>
    </ThemeProvider>
  )
}

/** Puts the saved choice on the page before it is first painted. */
const MODE_SCRIPT = modeScript(
  () => styleProps(htmlStyles).className ?? "",
  THEME_COOKIE
)

function Document({ children }: { children: ReactNode }) {
  const { mode } = useTheme()
  return (
    // The script above may have changed `data-mode` before React reads the page.
    <html lang="en" data-mode={mode} sx={htmlStyles} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MODE_SCRIPT }} />
        <HeadContent />
        <ThemeColorMeta light="#ffffff" dark="#0a0a0a" />
      </head>
      <body sx={styles.body}>
        <SiteProvider>{children}</SiteProvider>
        <Scripts />
      </body>
    </html>
  )
}
