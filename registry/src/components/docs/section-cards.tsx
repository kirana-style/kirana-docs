/**
 * `<!-- ::section-cards section="patterns" -->`: every page of a section but its index, each a
 * card with its title and what it is about. It reads the navigation the sidebar draws and the
 * pages' own descriptions, so a page is listed the day it is written. With no `section` it lists
 * the section of the page it is on. `index="…"` names the index where it is not at the section's
 * slug, and `columns="3"` draws a long list as smaller cards, three to a row.
 */
import { usePage } from "@kirana-docs/react/document"
import type { Directives } from "@kirana-docs/react/document"
import { sectionPages } from "@kirana-docs/react/navigation"
import { useDocs } from "@kirana-docs/react/provider"
import type { Sx } from "@kirana-style/core"

import { sectionCards } from "./section-cards.styles"

export function SectionCards({
  section,
  index,
  columns,
  sx,
}: {
  /** The section's slug; the page's own section where none is named. */
  section?: string
  /** The address of the section's index, which is not one of its pages. */
  index?: string
  /** `3` for a long list. */
  columns?: string
  sx?: Sx
}) {
  const { nav, pages, basePath, Link } = useDocs()
  const page = usePage()
  const listed = sectionPages(nav, pages, section ?? page?.section, {
    ...(index === undefined ? {} : { index }),
    ...(basePath === undefined ? {} : { basePath }),
  })
  if (listed.length === 0) return null
  const dense = columns === "3"
  return (
    <div sx={[sectionCards.grid, dense ? sectionCards.dense : null, sx]}>
      {listed.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          sx={[sectionCards.card, dense ? sectionCards.cardDense : null]}
        >
          <span sx={sectionCards.title}>{item.title}</span>
          {item.description ? (
            <span sx={sectionCards.description}>{item.description}</span>
          ) : null}
        </Link>
      ))}
    </div>
  )
}

/** The cards' directive, for `DocsDocument` beside the prose's. */
export const sectionCardsDirectives: Directives = {
  "section-cards": SectionCards,
}
