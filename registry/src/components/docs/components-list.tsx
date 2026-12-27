/**
 * `<!-- ::components-list -->`: every page of a section but its index, as a grid of links, for a
 * library's list of components. It reads the navigation the sidebar draws, so a page is listed
 * the day it is written. A page with `new: true` in its front matter carries a mark, and
 * `variant="new"` lists those pages alone. With no `section` it lists the section of the page it
 * is on; `index="…"` names the index where it is not at the section's slug.
 */
import { usePage } from "@kirana-docs/react/document"
import type { Directives } from "@kirana-docs/react/document"
import { sectionPages } from "@kirana-docs/react/navigation"
import { useDocs } from "@kirana-docs/react/provider"
import type { Sx } from "@kirana-style/core"

import { visuallyHidden } from "@/components/ui/visually-hidden.styles"

import { componentsList } from "./components-list.styles"

export function ComponentsList({
  section,
  index,
  variant,
  fresh = "New",
  sx,
}: {
  /** The section's slug; the page's own section where none is named. */
  section?: string
  /** The address of the section's index, which is not one of its pages. */
  index?: string
  /** `new` for the new pages alone. */
  variant?: string
  /** What a new page's mark says to a screen reader. */
  fresh?: string
  sx?: Sx
}) {
  const { nav, pages, basePath, Link } = useDocs()
  const page = usePage()
  const only = variant === "new"
  const listed = sectionPages(nav, pages, section ?? page?.section, {
    ...(index === undefined ? {} : { index }),
    ...(basePath === undefined ? {} : { basePath }),
  }).filter((item) => !only || item.new)
  if (listed.length === 0) return null
  return (
    <ul sx={[componentsList.grid, sx]}>
      {listed.map((item) => (
        <li key={item.href} sx={componentsList.item}>
          <Link href={item.href} sx={componentsList.link}>
            {item.title}
            {/* In a list of the new pages alone, the mark would say nothing. */}
            {item.new && !only ? (
              <>
                <span sx={visuallyHidden}> {fresh}</span>
                <span
                  sx={componentsList.fresh}
                  aria-hidden="true"
                  title={fresh}
                />
              </>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** The list's directive, for `DocsDocument` beside the prose's. */
export const componentsListDirectives: Directives = {
  "components-list": ComponentsList,
}
