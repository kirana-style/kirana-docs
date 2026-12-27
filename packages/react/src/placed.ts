import { useCallback, useLayoutEffect, useRef, useState } from "react"
import type { RefCallback, RefObject } from "react"

/**
 * A mark a list moves to one of its entries: what the heading mark of a table of contents and the
 * plate of a sidebar share. The entry is the list's element whose `attribute` holds `target`'s
 * value; `write` puts the mark there. The mark is placed after every render, since another page's
 * entries stand elsewhere, and when the list changes size, since its lines then wrap anew. It
 * carries `data-shown` while it has an entry that is drawn, and `data-placed` once it has been
 * drawn there: a transition written under `[data-placed]` slides between entries and never into
 * the first one.
 */
export function usePlaced<List extends HTMLElement, Mark extends HTMLElement>(
  /** What the entries are told apart by: `heading` for `data-heading`, one lower-case word. */
  key: string,
  target: () => string | undefined,
  write: (mark: Mark, entry: HTMLElement, list: List) => void
): {
  readonly list: RefCallback<List>
  readonly mark: RefObject<Mark | null>
  /** Places the mark now: after something moved that no render or resize tells of. */
  readonly place: () => void
} {
  const [root, list] = useState<List | null>(null)
  const mark = useRef<Mark>(null)
  // The caller's newest functions, read when the mark is placed.
  const latest = useRef({ target, write })

  const place = useCallback(() => {
    const element = mark.current
    if (!root || !element) return
    const wanted = latest.current.target()
    const entry = [...root.querySelectorAll<HTMLElement>(`[data-${key}]`)].find(
      (candidate) => candidate.dataset[key] === wanted
    )
    // An entry that is not drawn, as a row of a closed branch, has nowhere to be marked.
    if (!entry || entry.getClientRects().length === 0) {
      delete element.dataset.shown
      delete element.dataset.placed
      return
    }
    latest.current.write(element, entry, root)
    element.dataset.shown = ""
    if (element.dataset.placed === undefined) {
      // Drawn at its first place before a transition may start from there.
      element.getBoundingClientRect()
      element.dataset.placed = ""
    }
  }, [root, key])

  useLayoutEffect(() => {
    latest.current = { target, write }
    place()
  })

  useLayoutEffect(() => {
    if (!root) return
    const observer = new ResizeObserver(place)
    observer.observe(root)
    return () => observer.disconnect()
  }, [root, place])

  return { list, mark, place }
}
