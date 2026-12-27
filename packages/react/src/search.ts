import { useEffect, useRef, useState } from "react"
import type { SearchHit } from "@kirana-docs/core/search"

import { useDocs } from "./provider.tsx"

/** The hits of one section, under the label the navigation gives it. */
export type SearchGroup = {
  readonly label: string
  readonly hits: readonly SearchHit[]
}

/**
 * The state of a search dialog, with no dialog in it: the query, the hits grouped by section in
 * rank order, the hit Enter opens, and what opening one does. The records load each time `open`
 * turns true, and `loading` and `failed` say how that went. A frame gives `current` and `setCurrent` to its list (a command menu's highlighted
 * value) and calls `choose` from an item.
 */
export function useSearch(open: boolean): {
  query: string
  setQuery: (query: string) => void
  groups: readonly SearchGroup[]
  /** The id of the hit Enter opens: the one the reader moved to, else the best; `""` without hits. */
  current: string
  setCurrent: (id: string | null | undefined) => void
  /** Goes to a hit and clears the query; closing the dialog is the frame's. */
  choose: (hit: SearchHit) => void
  /** True while the records are on their way: no hits yet is not "nothing found". */
  loading: boolean
  /** True when they did not come. Opening search again asks for them again. */
  failed: boolean
} {
  const { search, loadSearch, navigate, nav } = useDocs()
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState("")
  // Which opening this is, counted as `open` turns true, and how the load of one ended: a load
  // is under way while the newest opening has not ended.
  const [opening, setOpening] = useState(0)
  const [wasOpen, setWasOpen] = useState(open)
  if (wasOpen !== open) {
    setWasOpen(open)
    if (open) setOpening(opening + 1)
  }
  const [ended, setEnded] = useState<{ opening: number; failed: boolean }>()

  useEffect(() => {
    if (!open || !loadSearch) return
    let live = true
    // Rendered again once the records are there, or are known not to come.
    const end = (failed: boolean) => () => {
      if (live) setEnded({ opening, failed })
    }
    loadSearch().then(end(false), end(true))
    return () => {
      live = false
    }
  }, [open, loadSearch, opening])

  const labels = new Map(nav.map((group) => [group.slug, group.label]))
  const grouped = new Map<string, SearchHit[]>()
  for (const hit of search(query)) {
    const label = labels.get(hit.record.section) ?? hit.record.section
    grouped.set(label, [...(grouped.get(label) ?? []), hit])
  }
  const ids = [...grouped.values()].flat().map((hit) => hit.record.id)

  return {
    query,
    setQuery,
    groups: [...grouped].map(([label, hits]) => ({ label, hits })),
    current: ids.includes(selected) ? selected : (ids[0] ?? ""),
    setCurrent: (id) => setSelected(id ?? ""),
    choose(hit) {
      setQuery("")
      navigate(hit.record.href)
    },
    loading: open && loadSearch !== undefined && ended?.opening !== opening,
    failed: ended?.opening === opening && ended.failed,
  }
}

/** Calls `toggle` on ⌘K or Ctrl+K, wherever the focus is; give it to one search per page. */
export function useSearchHotkey(toggle: () => void, enabled = true): void {
  // The caller's newest `toggle`, without listening again each time it is a new function.
  const latest = useRef(toggle)
  useEffect(() => {
    latest.current = toggle
  })
  useEffect(() => {
    if (!enabled) return
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        latest.current()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [enabled])
}
