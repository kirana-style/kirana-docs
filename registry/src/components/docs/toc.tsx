/**
 * The table of contents: a page's headings, the one being read marked, with a mark that slides
 * from entry to entry. Which heading that is and where the mark stands are the behaviour
 * package's; this file is the markup and the styles. Rendered on a server with nothing marked.
 */
import type { PageHeading } from "@kirana-docs/core/types"
import { useActiveHeading, useHeadingMark } from "@kirana-docs/react/headings"
import type { Sx } from "@kirana-style/core"

import { toc } from "./toc.styles"

export function TableOfContents({
  headings,
  label = "On this page",
  sx,
  markSx,
}: {
  headings: readonly PageHeading[]
  /** The list's name, shown above it and read out as the landmark's. */
  label?: string
  sx?: Sx
  /** The mark's own styles, after the default's: a site's colour or picture for it. */
  markSx?: Sx
}) {
  const active = useActiveHeading(headings)
  const { list, mark } = useHeadingMark<HTMLDivElement, HTMLSpanElement>(active)

  if (headings.length === 0) return null

  return (
    <nav sx={[toc.nav, sx]} aria-label={label}>
      <p sx={toc.label}>{label}</p>
      <div ref={list} sx={toc.list}>
        <span ref={mark} aria-hidden="true" sx={[toc.mark, markSx]} />
        {headings.map((heading) => (
          <a
            key={heading.id}
            href={`#${heading.id}`}
            sx={[toc.entry, heading.level > 2 ? toc.nested : null]}
            data-heading={heading.id}
            aria-current={heading.id === active ? "location" : undefined}
          >
            {heading.text}
          </a>
        ))}
      </div>
    </nav>
  )
}
