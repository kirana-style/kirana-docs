/**
 * One docs page: where it is, what a reader can do with it and the pages beside it above the
 * article; its source and those two pages again under it; the table of contents beside it on a
 * wide screen. This file puts the frame's parts together, and is the one a site changes to give a
 * part its own look or to leave one out: each part's own props are in its own file.
 */
import type { ReactNode } from "react"
import type { PageHeading, PageMeta } from "@kirana-docs/core/types"
import { trailOf } from "@kirana-docs/react/navigation"
import type { LinkedTab } from "@kirana-docs/react/navigation"
import { usePreference, widePreference } from "@kirana-docs/react/preferences"
import { useDocs } from "@kirana-docs/react/provider"
import type { Sx } from "@kirana-style/core"

import { Breadcrumb } from "./breadcrumb"
import { PageActions } from "./page-actions"
import type { Assistant } from "./page-actions"
import { PageSource } from "./page-source"
import { page as styles } from "./page.styles"
import { Pager, PagerArrows } from "./pager"
import { TableOfContents } from "./toc"
import { WidthToggle } from "./width-toggle"

export function DocsPage({
  page,
  headings,
  previous,
  next,
  updated,
  tabs = [],
  lead,
  railFooter,
  assistants,
  pagerTile,
  pagerTileSx,
  tocMarkSx,
  widthToggleSx,
  children,
  sx,
}: {
  page: PageMeta
  /** The page's headings, for the table of contents (`pageHeadings`). */
  headings: readonly PageHeading[]
  /** The pages before and after it in the navigation (`neighbours`). */
  previous?: PageMeta | undefined
  next?: PageMeta | undefined
  /** The day the page last changed, `YYYY-MM-DD` (`updatedDay`): said under the article. */
  updated?: string | undefined
  /** The docs' tabs, where it has any: the breadcrumb starts at the page's. */
  tabs?: readonly LinkedTab[]
  /** A site's own mark before the breadcrumb: the page's logo. */
  lead?: ReactNode
  /** A site's own part under the table of contents. */
  railFooter?: ReactNode
  /** The assistants the page's menu opens it in, with a site's logos for them; none for `[]`. */
  assistants?: readonly Assistant[]
  /** A site's own drawing in each of the pager's tiles, and the tile's own colours. */
  pagerTile?: (side: "previous" | "next") => ReactNode
  pagerTileSx?: Sx
  /** The mark of the heading a reader is at, in the table of contents: a site's colours. */
  tocMarkSx?: Sx
  /** The width control's own look. */
  widthToggleSx?: Sx
  /** The page's document. */
  children: ReactNode
  sx?: Sx
}) {
  const { nav } = useDocs()
  const [wide] = usePreference(widePreference)

  return (
    <div sx={[styles.grid, sx]}>
      <article sx={styles.article} data-wide={wide ? "" : undefined}>
        <div sx={styles.top}>
          <span sx={styles.lead}>
            {lead}
            <Breadcrumb crumbs={trailOf(nav, tabs, page.section)} />
          </span>
          <span sx={styles.tools}>
            <WidthToggle {...(widthToggleSx ? { sx: widthToggleSx } : {})} />
            <PageActions
              href={page.href}
              {...(assistants ? { assistants } : {})}
            />
            <PagerArrows previous={previous} next={next} />
          </span>
        </div>
        {children}
        <div sx={styles.foot}>
          <PageSource page={page} updated={updated} />
          <Pager
            previous={previous}
            next={next}
            {...(pagerTile ? { tile: pagerTile } : {})}
            {...(pagerTileSx ? { tileSx: pagerTileSx } : {})}
          />
        </div>
      </article>
      <aside sx={styles.rail}>
        <TableOfContents
          headings={headings}
          {...(tocMarkSx ? { markSx: tocMarkSx } : {})}
        />
        {railFooter ? <div sx={styles.railFooter}>{railFooter}</div> : null}
      </aside>
    </div>
  )
}
