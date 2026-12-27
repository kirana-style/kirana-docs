import { useCallback, useState } from "react"
import type { RefCallback } from "react"
import { isBranch } from "@kirana-docs/core/types"
import type {
  NavBranch,
  NavGroup,
  NavItem,
  PageMeta,
} from "@kirana-docs/core/types"

/**
 * A top-level part of the docs with a sidebar of its own: the sections it owns, in the sidebar's
 * order. A frame's tabs hold more (a label, an address, an icon); these functions keep what they
 * are given.
 */
export type DocsTab = {
  readonly id: string
  readonly sections: readonly string[]
}

/**
 * The section of the page at an address. A page published once per variant is found by the
 * address its variants share too, which is the one the navigation lists.
 */
export function sectionOf(
  pages: readonly PageMeta[],
  href: string
): string | undefined {
  return pages.find((page) => page.href === href || page.variant?.of === href)
    ?.section
}

/** The tab a page belongs to, by its section; the first tab where none owns it. */
export function tabFor<Tab extends DocsTab>(
  tabs: readonly Tab[],
  section: string | undefined
): Tab | undefined {
  return (
    tabs.find(
      (tab) => section !== undefined && tab.sections.includes(section)
    ) ?? tabs[0]
  )
}

/** One step of where a page is. The step a reader is at has no address. */
export type Crumb = { readonly label: string; readonly href?: string }

/**
 * Where a page is, from the outside in: its tab, which links to the tab's own address, then its
 * section, which is where the reader is. A section named as its tab is said once, and a page whose
 * section the navigation lacks is in its tab alone.
 */
export function trailOf(
  nav: readonly NavGroup[],
  tabs: readonly (DocsTab & {
    readonly label: string
    readonly href: string
  })[],
  section: string | undefined
): Crumb[] {
  const tab = tabFor(tabs, section)
  const group = nav.find((each) => each.slug === section)
  return [
    ...(tab && tab.label !== group?.label
      ? [{ label: tab.label, href: tab.href }]
      : []),
    ...(group ? [{ label: group.label }] : []),
  ]
}

/** A tab's groups of the navigation, in the tab's order; a section the navigation lacks is left out. */
export function groupsOf(
  nav: readonly NavGroup[],
  tab: DocsTab | undefined
): NavGroup[] {
  return (tab?.sections ?? [])
    .map((slug) => nav.find((group) => group.slug === slug))
    .filter((group) => group !== undefined)
}

/** A page as a filter finds it: its group, and where it is as the sidebar says it. */
export type FoundPage = {
  readonly item: NavItem
  readonly group: string
  readonly trail: string
}

/**
 * The pages whose title or place holds every word of a query, across every group, in the
 * navigation's order: what a sidebar's filter lists. None for a query without a word.
 */
export function filterNav(
  nav: readonly NavGroup[],
  query: string
): FoundPage[] {
  const words = [...new Set(query.toLowerCase().split(/\s+/).filter(Boolean))]
  if (words.length === 0) return []
  return nav
    .flatMap((group) =>
      group.items.flatMap((node): FoundPage[] =>
        isBranch(node)
          ? node.items.map((item) => ({
              item,
              group: group.label,
              trail: `${group.label} › ${node.label}`,
            }))
          : [{ item: node, group: group.label, trail: group.label }]
      )
    )
    .filter(({ item, trail }) => {
      const text = `${item.title} ${trail}`.toLowerCase()
      return words.every((word) => text.includes(word))
    })
}

/**
 * Whether a branch of the sidebar is open: at first when it holds the current page, and again
 * whenever the reader navigates into it. Otherwise it stays as the reader left it.
 */
export function useBranch(
  branch: NavBranch,
  current: string
): [open: boolean, setOpen: (open: boolean) => void] {
  const holds = branch.items.some((item) => item.href === current)
  const [open, setOpen] = useState(holds)
  const [held, setHeld] = useState(holds)
  if (held !== holds) {
    setHeld(holds)
    if (holds) setOpen(true)
  }
  return [open, setOpen]
}

/**
 * Keeps a scrolling element where the reader left it, across the pages of one visit: a sidebar
 * that is drawn again on each page does not jump back to its top. Give what it returns to the
 * element as its `ref`. A browser that refuses storage starts at the top.
 */
export function useScrollMemory(key: string): RefCallback<HTMLElement> {
  return useCallback(
    (element) => {
      if (!element) return
      try {
        element.scrollTop = Number(sessionStorage.getItem(key) ?? 0)
      } catch {
        // Storage is refused: nothing to return to.
      }
      const save = () => {
        try {
          sessionStorage.setItem(key, String(element.scrollTop))
        } catch {
          // And nothing to keep.
        }
      }
      element.addEventListener("scroll", save, { passive: true })
      return () => element.removeEventListener("scroll", save)
    },
    [key]
  )
}
