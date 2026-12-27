/**
 * Where a page is: the steps down to it, the last one where the reader is. The steps are the
 * behaviour package's (`trailOf`); this file is the markup and the styles.
 */
import { useDocs } from "@kirana-docs/react/provider"
import type { Crumb } from "@kirana-docs/react/navigation"
import { props as styleProps } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"

import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import { breadcrumb } from "./breadcrumb.styles"

export function Breadcrumb({
  crumbs,
  label = "Breadcrumb",
  sx,
}: {
  crumbs: readonly Crumb[]
  /** The landmark's name, read out and not shown. */
  label?: string
  sx?: Sx
}) {
  const { Link } = useDocs()

  if (crumbs.length === 0) return null

  return (
    <nav sx={sx} aria-label={label}>
      <ol sx={breadcrumb.list}>
        {crumbs.map((crumb, index) => {
          const here = index === crumbs.length - 1 ? "location" : undefined
          return (
            <li key={crumb.label} sx={breadcrumb.step}>
              {index > 0 ? (
                <IconPlaceholder
                  lucide="ChevronRightIcon"
                  tabler="IconChevronRight"
                  hugeicons="ArrowRight01Icon"
                  phosphor="CaretRightIcon"
                  remixicon="RiArrowRightSLine"
                  aria-hidden="true"
                  {...styleProps(breadcrumb.separator)}
                />
              ) : null}
              {crumb.href === undefined ? (
                <span sx={breadcrumb.here} aria-current={here}>
                  {crumb.label}
                </span>
              ) : (
                <Link
                  href={crumb.href}
                  sx={breadcrumb.link}
                  aria-current={here}
                >
                  {crumb.label}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
