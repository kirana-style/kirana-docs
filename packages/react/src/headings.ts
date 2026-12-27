import { useEffect, useState } from "react"
import type { RefCallback, RefObject } from "react"

import { usePlaced } from "./placed.ts"

/**
 * The heading a reader is at, for a table of contents: the last one to have crossed near the top
 * of the viewport, and the page's last once it is scrolled to its end, which a short closing
 * section never reaches otherwise. Undefined on the server, above the first heading, and for
 * headings the page does not hold.
 */
export function useActiveHeading(
  headings: readonly { readonly id: string }[],
  /** How far below the viewport's top a heading counts as reached, in pixels. */
  offset = 120
): string | undefined {
  const [active, setActive] = useState<string>()
  // One value for the same headings, so a list built again on every render measures nothing anew.
  const ids = headings.map((heading) => heading.id).join("\n")

  useEffect(() => {
    const elements = ids
      .split("\n")
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null)
    const update = () => {
      const atEnd =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4
      const reached = elements.filter(
        (element) => element.getBoundingClientRect().top < offset
      )
      setActive((atEnd ? elements.at(-1) : reached.at(-1))?.id)
    }
    update()
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    return () => {
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [ids, offset])

  return active
}

/**
 * A mark that slides beside a table of contents to the entry of the heading a reader is at. The
 * frame puts `list` on the element that holds the entries and the mark, `mark` on the mark, and
 * `data-heading`, with the heading's id, on each entry. The list is the mark's containing block
 * (`position: relative`), and the mark starts at its top.
 *
 * The mark is moved with `translate`, down to the middle of the active entry: after every render,
 * since another page's entries stand elsewhere, and when the list changes size, since its lines
 * then wrap anew. It carries `data-shown` while there is an entry to stand at, and `data-placed`
 * once it has been drawn there: a transition written under `[data-placed]` slides between entries
 * and never into the first one.
 */
export function useHeadingMark<
  List extends HTMLElement = HTMLElement,
  Mark extends HTMLElement = HTMLElement,
>(
  active: string | undefined
): {
  readonly list: RefCallback<List>
  readonly mark: RefObject<Mark | null>
} {
  const { list, mark } = usePlaced<List, Mark>(
    "heading",
    () => active,
    (element, entry) => {
      element.style.translate = `0 ${entry.offsetTop + entry.offsetHeight / 2}px`
    }
  )
  return { list, mark }
}
