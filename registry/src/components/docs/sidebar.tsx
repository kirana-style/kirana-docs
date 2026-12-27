/**
 * The docs sidebar: a part of the navigation as labelled sections, pages as rows, a section's
 * sub-groups as branches that open and close, with a plate behind the page a reader is on that
 * slides under the pointer. It can lead with a field that filters every page by its title.
 *
 * Which pages a query finds and where its words are in a title, whether a branch is open, where
 * the plate stands and where the list was scrolled to are the behaviour package's. This file is
 * the markup, the styles and the words.
 */
import { useState } from "react"
import type { ReactNode } from "react"
import { isBranch } from "@kirana-docs/core/types"
import type { NavBranch, NavGroup, NavItem } from "@kirana-docs/core/types"
import {
  filterNav,
  matchParts,
  useBranch,
  useRowPlate,
  useScrollMemory,
} from "@kirana-docs/react/navigation"
import { useDocs } from "@kirana-docs/react/provider"
import { props as styleProps } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { visuallyHidden } from "@/components/ui/visually-hidden.styles"
import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import { sidebar } from "./sidebar.styles"

const WORDS = {
  name: "Documentation",
  filter: "Filter pages",
  placeholder: "Filter pages…",
  clear: "Clear the filter",
  count: (pages: number) =>
    pages === 1 ? "1 page in every section" : `${pages} pages in every section`,
  none: "No page titles match",
  noneHint: "Try fewer words, or search the text of every page.",
  fresh: "New",
}

/** What a site draws of its own in the sidebar, and the row a reader is on. */
type Looks = {
  current: string
  /** A page's own mark before its title: a logo. */
  icon?: ((item: NavItem) => ReactNode) | undefined
  /** The mark of the page a reader is on, after the default's. */
  markSx?: Sx | undefined
  fresh: string
}

function Row({
  item,
  label,
  trail,
  looks,
}: {
  item: NavItem
  /** The title as shown, where a filter marked its words. */
  label?: ReactNode
  /** Where the page is, under its title in a filter's results. */
  trail?: string
  looks: Looks
}) {
  const { Link } = useDocs()
  const here = item.href === looks.current
  return (
    <Link
      href={item.href}
      data-row={item.href}
      aria-current={here ? "page" : undefined}
      sx={sidebar.row}
    >
      {here ? (
        <span sx={[sidebar.mark, looks.markSx]} aria-hidden="true" />
      ) : null}
      {looks.icon?.(item)}
      <span sx={sidebar.rowLabel}>
        {label ?? item.title}
        {item.new ? (
          <>
            <span sx={visuallyHidden}> {looks.fresh}</span>
            <span sx={sidebar.fresh} aria-hidden="true" title={looks.fresh} />
          </>
        ) : null}
        {trail ? <span sx={sidebar.trail}>{trail}</span> : null}
      </span>
      {item.kind ? <span sx={sidebar.kind}>{item.kind}</span> : null}
    </Link>
  )
}

function Branch({ branch, looks }: { branch: NavBranch; looks: Looks }) {
  const [open, setOpen] = useBranch(branch, looks.current)
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger
        data-row={`branch:${branch.label}`}
        {...styleProps(sidebar.row)}
      >
        <span sx={sidebar.rowLabel}>{branch.label}</span>
        <span
          sx={sidebar.chevron}
          data-open={open ? "" : undefined}
          aria-hidden="true"
        >
          <IconPlaceholder
            lucide="ChevronRightIcon"
            tabler="IconChevronRight"
            hugeicons="ArrowRight01Icon"
            phosphor="CaretRightIcon"
            remixicon="RiArrowRightSLine"
            {...styleProps(sidebar.chevronIcon)}
          />
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div sx={sidebar.branch}>
          {branch.items.map((item) => (
            <Row key={item.href} item={item} looks={looks} />
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

export function Sidebar({
  current,
  groups,
  head,
  filter = false,
  header,
  footer,
  icon,
  onNavigate,
  scrollKey = "docs-ui:sidebar-scroll",
  words,
  sx,
  labelSx,
  markSx,
}: {
  /** The address of the page a reader is on. */
  current: string
  /** The sections to list: a tab's (`groupsOf`), or the whole navigation. */
  groups: readonly NavGroup[]
  /** What leads the sidebar: a search field. */
  head?: ReactNode
  /** Whether a field filters the pages by title, across the whole navigation. */
  filter?: boolean
  /** A site's own part under what leads, and under the list. */
  header?: ReactNode
  footer?: ReactNode
  /** A page's own mark before its title: a logo. */
  icon?: (item: NavItem) => ReactNode
  /** Called when Enter in the filter went to a page: a sheet the sidebar is in closes. */
  onNavigate?: () => void
  /** Where the list's scroll position is kept for the visit. */
  scrollKey?: string
  /** The sidebar's words, each in place of the default's. */
  words?: Partial<typeof WORDS>
  sx?: Sx
  /** A section's name, after the default's: a site's colour for it. */
  labelSx?: Sx
  /** The mark of the page a reader is on, after the default's. */
  markSx?: Sx
}) {
  const { nav, navigate } = useDocs()
  const said = { ...WORDS, ...words }
  const [query, setQuery] = useState("")
  const found = filterNav(nav, query)
  const filtering = query.trim() !== ""
  const { list, plate, onPointerOver, onPointerLeave } = useRowPlate<
    HTMLElement,
    HTMLDivElement
  >(current)
  const scroller = useScrollMemory(scrollKey)
  const looks: Looks = { current, icon, markSx, fresh: said.fresh }

  return (
    <div sx={[sidebar.root, sx]}>
      {head ? <div sx={sidebar.head}>{head}</div> : null}
      {filter ? (
        <div sx={sidebar.head}>
          <label sx={sidebar.filter}>
            <IconPlaceholder
              lucide="ListFilterIcon"
              tabler="IconFilter"
              hugeicons="FilterHorizontalIcon"
              phosphor="FunnelIcon"
              remixicon="RiFilterLine"
              aria-hidden="true"
              {...styleProps(sidebar.filterIcon)}
            />
            <input
              type="text"
              inputMode="search"
              enterKeyHint="go"
              autoComplete="off"
              sx={sidebar.filterInput}
              placeholder={said.placeholder}
              aria-label={said.filter}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                // Escape clears what was typed before it closes what the sidebar is in.
                if (event.key === "Escape" && query) {
                  event.stopPropagation()
                  setQuery("")
                }
                if (event.key === "Enter" && found[0]) {
                  // The key is spent here: what takes the focus when a sheet closes on it
                  // would otherwise be pressed by the same key.
                  event.preventDefault()
                  navigate(found[0].item.href)
                  setQuery("")
                  onNavigate?.()
                }
              }}
            />
            {query ? (
              <button
                type="button"
                sx={sidebar.clear}
                aria-label={said.clear}
                title={said.clear}
                onClick={() => setQuery("")}
              >
                <IconPlaceholder
                  lucide="XIcon"
                  tabler="IconX"
                  hugeicons="Cancel01Icon"
                  phosphor="XIcon"
                  remixicon="RiCloseLine"
                  aria-hidden="true"
                  {...styleProps(sidebar.clearIcon)}
                />
              </button>
            ) : null}
          </label>
        </div>
      ) : null}
      {header ? <div sx={sidebar.header}>{header}</div> : null}
      <div ref={scroller} sx={sidebar.scroller}>
        <nav
          ref={list}
          aria-label={said.name}
          sx={sidebar.list}
          onPointerOver={onPointerOver}
          onPointerLeave={onPointerLeave}
        >
          <div ref={plate} sx={sidebar.plate} aria-hidden="true" />
          {!filtering ? (
            groups.map((group) => (
              <div key={group.slug} sx={sidebar.group}>
                <span sx={[sidebar.label, labelSx]}>{group.label}</span>
                {group.items.map((node) =>
                  isBranch(node) ? (
                    <Branch key={node.label} branch={node} looks={looks} />
                  ) : (
                    <Row key={node.href} item={node} looks={looks} />
                  )
                )}
              </div>
            ))
          ) : found.length > 0 ? (
            <>
              <p sx={sidebar.count} role="status">
                {said.count(found.length)}
              </p>
              {found.map(({ item, trail }) => (
                <Row
                  key={item.href}
                  item={item}
                  looks={looks}
                  trail={trail}
                  label={matchParts(item.title, query).map((part, index) =>
                    part.match ? (
                      <mark key={index} sx={sidebar.match}>
                        {part.text}
                      </mark>
                    ) : (
                      part.text
                    )
                  )}
                />
              ))}
            </>
          ) : (
            <p sx={sidebar.empty} role="status">
              <span sx={sidebar.emptyTitle}>{said.none}</span>
              {said.noneHint}
            </p>
          )}
        </nav>
      </div>
      {footer ? <div sx={sidebar.footer}>{footer}</div> : null}
    </div>
  )
}
