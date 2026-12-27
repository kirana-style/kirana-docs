import { useCallback, useLayoutEffect, useRef, useState } from "react"
import type { PointerEvent, RefCallback, RefObject } from "react"
import { isBranch } from "@kirana-docs/core/types"

import { usePlaced } from "./placed.ts"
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

/** A tab as a frame draws it: named, and linked to its own address, its first page. */
export type LinkedTab = DocsTab & {
  readonly label: string
  readonly href: string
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
  tabs: readonly LinkedTab[],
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

/** A page as a list of a section's pages shows it: its entry in the navigation, and what it is about. */
export type ListedPage = NavItem & { readonly description?: string }

/**
 * A section's pages in the navigation's order, its branches' pages among them, without the
 * section's own index: the page at `index`, or at the section's slug under the docs' address
 * where none is named. Each has its page's description; a page published once per variant has
 * its default variant's. None for a section the navigation lacks.
 */
export function sectionPages(
  nav: readonly NavGroup[],
  pages: readonly PageMeta[],
  section: string | undefined,
  { index, basePath = "/docs" }: { index?: string; basePath?: string } = {}
): ListedPage[] {
  const group = nav.find((each) => each.slug === section)
  if (!group) return []
  const left = index ?? `${basePath}/${group.slug}`
  return group.items
    .flatMap((node): readonly NavItem[] =>
      isBranch(node) ? node.items : [node]
    )
    .filter((item) => item.href !== left)
    .map((item) => {
      const description = pages.find(
        (page) =>
          page.href === item.href ||
          (page.variant?.default === true && page.variant.of === item.href)
      )?.description
      return description ? { ...item, description } : item
    })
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
  const words = wordsOf(query)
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

/** The words of a query, in lower case, each once. */
const wordsOf = (query: string) => [
  ...new Set(query.toLowerCase().split(/\s+/).filter(Boolean)),
]

/** A stretch of a text, and whether a query's word is what it holds. */
export type MatchPart = { readonly text: string; readonly match: boolean }

/**
 * A text cut where a query's words are in it, whatever their case, so a frame can mark them: what
 * a filter's result shows of why it was found. The whole text, unmatched, for a query without a
 * word.
 */
export function matchParts(text: string, query: string): MatchPart[] {
  const words = wordsOf(query)
  if (words.length === 0) return text ? [{ text, match: false }] : []
  const escaped = words.map((word) =>
    word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  )
  return text
    .split(new RegExp(`(${escaped.join("|")})`, "gi"))
    .map((part, index) => ({ text: part, match: index % 2 === 1 }))
    .filter((part) => part.text !== "")
}

/**
 * A plate that rests behind the current page's row of a sidebar and slides under the pointer. The
 * frame puts `list` on the element that holds the rows and the plate (the plate's containing
 * block, `position: relative`), with `onPointerOver` and `onPointerLeave`; `plate` on the plate,
 * which starts at the list's top and takes no pointer (`pointer-events: none`); and `data-row` on
 * each row, a page's with its address.
 *
 * The plate is moved with `translate` and sized with `height` to the row the pointer is over,
 * and to the current page's when it is over none: between two rows, or outside the list. It
 * carries `data-shown` while that row is drawn (a page in a closed branch is not), and
 * `data-placed` once it has been drawn somewhere, so a transition written under `[data-placed]`
 * never slides into the first place. `place` puts it there again after a branch opens or closes.
 */
export function useRowPlate<
  List extends HTMLElement = HTMLElement,
  Plate extends HTMLElement = HTMLElement,
>(
  current: string
): {
  readonly list: RefCallback<List>
  readonly plate: RefObject<Plate | null>
  readonly place: () => void
  readonly onPointerOver: (event: PointerEvent<HTMLElement>) => void
  readonly onPointerLeave: () => void
} {
  // Kept out of state: the pointer moves the plate without the sidebar rendering again.
  const hovered = useRef<string | undefined>(undefined)
  const { list, mark, place } = usePlaced<List, Plate>(
    "row",
    () => hovered.current ?? current,
    (plate, row, root) => {
      const outer = root.getBoundingClientRect()
      const inner = row.getBoundingClientRect()
      plate.style.translate = `0 ${inner.top - outer.top}px`
      plate.style.height = `${inner.height}px`
    }
  )
  const over = (row: string | undefined) => {
    if (hovered.current === row) return
    hovered.current = row
    place()
  }
  return {
    list,
    plate: mark,
    place,
    onPointerOver: (event) =>
      over(
        (event.target as Element).closest<HTMLElement>("[data-row]")?.dataset
          .row
      ),
    onPointerLeave: () => over(undefined),
  }
}

/**
 * A plate under the active tab of a row that slides over from the tab it was under. Each tab
 * draws its own plate, so a page written on a server has it in place; the frame puts `row` on the
 * element that holds the tabs and `plate` on the active tab's plate, which fills its tab
 * (`position: absolute; inset: 0`).
 *
 * When `active` changes, the new plate is put back over the old one's box, with `translate` and
 * its right edge, and then let go: the plate's own transition of `translate` and `right` takes it
 * to its place, in the time and with the curve its styles give, and at once where they give
 * none (a reader who asked for less motion). The first plate, and one after a page with no
 * active tab, is drawn where it stands.
 */
export function useTabPlate<
  Row extends HTMLElement = HTMLElement,
  Plate extends HTMLElement = HTMLElement,
>(
  active: string | undefined
): {
  readonly row: RefObject<Row | null>
  readonly plate: RefObject<Plate | null>
} {
  const row = useRef<Row>(null)
  const plate = useRef<Plate>(null)
  const last = useRef<{ left: number; width: number } | undefined>(undefined)

  useLayoutEffect(() => {
    const frame = row.current
    const element = plate.current
    if (!frame || !element) {
      last.current = undefined
      return
    }
    const box = {
      // From the row's own start, so a row scrolled since the last move still measures true.
      left:
        element.getBoundingClientRect().left -
        frame.getBoundingClientRect().left +
        frame.scrollLeft,
      width: element.offsetWidth,
    }
    const from = last.current
    last.current = box
    // The same box: the same tab again, with nowhere to come from.
    if (!from || `${from.left} ${from.width}` === `${box.left} ${box.width}`)
      return
    const { style } = element
    style.transition = "none"
    style.translate = `${from.left - box.left}px 0`
    style.right = `${box.width - from.width}px`
    // Drawn at the old place before its transition takes it to the new one.
    element.getBoundingClientRect()
    style.transition = ""
    style.translate = ""
    style.right = ""
  }, [active])

  return { row, plate }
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
