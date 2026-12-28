import { css } from "@kirana-style/core"
import { Outlet, createFileRoute, useLocation } from "@tanstack/react-router"

import { DocsLayout } from "@/components/docs/layout"
import { ThemeMenu } from "@/components/docs/theme-menu"
import { MadeWith, SiteName } from "@/components/site-parts"
import { space } from "@/lib/kirana/scales"

import { site } from "../../site.config.ts"

const styles = {
  // On the line the pages' names start at.
  end: css({ marginInline: space[3] }),
}

export const Route = createFileRoute("/_docs")({ component: Docs })

/**
 * The frame round every page of the docs. It stays in place while a reader moves about. Its name
 * starts with `_`, so it has no address of its own: `/docs` is a page like the others.
 */
function Docs() {
  const current = useLocation({
    select: ({ pathname }) => pathname.replace(/\/+$/, ""),
  })
  return (
    <DocsLayout
      current={current}
      logo={<SiteName />}
      badge="Docs"
      links={site.links}
      actions={<ThemeMenu />}
      sidebarFooter={<MadeWith sx={styles.end} />}
    >
      <Outlet />
    </DocsLayout>
  )
}
