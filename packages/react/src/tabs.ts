import { useCallback, useState, useSyncExternalStore } from "react"

/** A tab of a page's content: the slug its panel carries, and the name it shows. */
export type ContentTab = { slug: string; name: string }

/** The address also changes when the reader goes back or forward. */
function subscribe(changed: () => void) {
  window.addEventListener("popstate", changed)
  return () => window.removeEventListener("popstate", changed)
}

/**
 * Which tab of a group is open, and `choose`, which opens another and writes it into the address
 * (`?tab=slug`), so a link to the page opens the same one. The address names a tab only after
 * hydration, so the server and the first render agree on the first tab. One page may hold
 * several groups: an address that names another group's tab leaves this one where it was.
 */
export function useTabs(
  tabs: readonly { slug: string }[],
  /** The address's parameter that names the open tab. */
  param = "tab"
): {
  /** The open tab's slug; undefined for a group with no tab. */
  value: string | undefined
  choose: (slug: string) => void
} {
  const named = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get(param),
    () => null
  )
  const has = (slug: string | null | undefined): slug is string =>
    tabs.some((tab) => tab.slug === slug)
  const [kept, setKept] = useState<string>()
  // What the address names is kept, for when it next names a tab of another group.
  const wanted = has(named) ? named : undefined
  if (wanted !== undefined && wanted !== kept) setKept(wanted)

  const choose = useCallback(
    (slug: string) => {
      setKept(slug)
      const url = new URL(window.location.href)
      url.searchParams.set(param, slug)
      // In place: opening a tab is not a step to go back over.
      window.history.replaceState(window.history.state, "", url)
    },
    [param]
  )
  return { value: wanted ?? (has(kept) ? kept : tabs[0]?.slug), choose }
}

/**
 * For a tab's `onFocus`: brings the tab into view in a row that scrolls, and moves nothing
 * when it is in view already. A row moved through with the arrow keys focuses the next tab
 * without scrolling to it.
 */
export function revealTab(event: { currentTarget: Element }): void {
  event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })
}
