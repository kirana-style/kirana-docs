/**
 * The docs' sections as a row of tabs, with a plate under the one a reader is in that slides
 * over from the tab it was under. Which tab a page belongs to and where the plate comes from are
 * the behaviour package's; this file is the markup and the styles.
 */
import type { ReactNode } from "react"
import { useTabPlate } from "@kirana-docs/react/navigation"
import type { LinkedTab } from "@kirana-docs/react/navigation"
import { useDocs } from "@kirana-docs/react/provider"
import type { Sx } from "@kirana-style/core"

import { sectionTabs } from "./section-tabs.styles"

export function SectionTabs({
  tabs,
  active,
  links = [],
  mark,
  label = "Documentation sections",
  sx,
}: {
  tabs: readonly LinkedTab[]
  /** The id of the tab a reader is in (`tabFor`). */
  active: string | undefined
  /** Links after the last tab, drawn as tabs: they lead out of the docs, so none is the active one. */
  links?: readonly { label: string; href: string }[]
  /** A tab's own mark before its name. */
  mark?: (tab: LinkedTab) => ReactNode
  /** The landmark's name, read out and not shown. */
  label?: string
  sx?: Sx
}) {
  const { Link } = useDocs()
  const { row, plate } = useTabPlate<HTMLElement, HTMLSpanElement>(active)

  return (
    <nav ref={row} sx={[sectionTabs.row, sx]} aria-label={label}>
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          aria-current={tab.id === active ? "true" : undefined}
          sx={sectionTabs.tab}
        >
          {/* Each tab draws its own plate, so a page written on a server has it in place. */}
          {tab.id === active ? (
            <span ref={plate} sx={sectionTabs.plate} aria-hidden="true" />
          ) : null}
          <span sx={sectionTabs.content}>
            {mark?.(tab)}
            {tab.label}
          </span>
        </Link>
      ))}
      {links.map((link) => (
        <Link key={link.href} href={link.href} sx={sectionTabs.tab}>
          <span sx={sectionTabs.content}>{link.label}</span>
        </Link>
      ))}
    </nav>
  )
}
