/**
 * `<!-- ::start:details -->` … `<!-- ::end:details -->`: a part of the page a reader unfolds. Its
 * title is its first line, bold or a heading:
 *
 *     <!-- ::start:details -->
 *     **Why the order matters**
 *
 *     The text that is folded.
 *     <!-- ::end:details -->
 *
 * The title is content, so the page's Markdown keeps it. A heading is in the table of contents
 * too, and is linked to. `<!-- ::start:details open -->` starts it unfolded. It is the browser's
 * own `<details>`: it works before the page's scripts run, and the browser's search on the page
 * opens it. One does not hold another: a block ends at the first end of its name.
 */
import type { ReactNode } from "react"
import { useDetailsTarget, useDetailsTitle } from "@kirana-docs/react/details"
import type { Directives } from "@kirana-docs/react/document"
import { props as styleProps } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"

import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import { details } from "./details.styles"

export function Details({
  open,
  label = "Details",
  children,
  sx,
}: {
  /** Written, at any value: it starts unfolded. */
  open?: string
  /** The title of a block that starts with none. */
  label?: string
  children?: ReactNode
  sx?: Sx
}) {
  const ref = useDetailsTarget()
  const { title = label, heading, body } = useDetailsTitle(children)
  return (
    <details
      ref={ref}
      open={open !== undefined}
      // A reader may have opened it before the page's scripts ran.
      suppressHydrationWarning
      sx={[details.root, sx]}
    >
      <summary sx={details.summary}>
        <IconPlaceholder
          lucide="ChevronRightIcon"
          tabler="IconChevronRight"
          hugeicons="ArrowRight01Icon"
          phosphor="CaretRightIcon"
          remixicon="RiArrowRightSLine"
          aria-hidden="true"
          {...styleProps(details.chevron)}
        />
        {heading ? (
          <heading.tag id={heading.id} {...styleProps(details.title)}>
            {title}
          </heading.tag>
        ) : (
          <span sx={details.title}>{title}</span>
        )}
      </summary>
      <div sx={details.body}>{body}</div>
    </details>
  )
}

/** The directive, for `DocsDocument` beside the prose's. */
export const detailsDirectives: Directives = { details: Details }
