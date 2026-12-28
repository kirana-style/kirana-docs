import { useCallback, useMemo, useState } from "react"

import { createPreference, usePreference } from "./preferences.ts"

const keyOf = (id: string) => `docs-ui:banner:${id}`

/**
 * Whether the reader has dismissed a notice, and `dismiss`, which remembers it for good and in
 * every tab. `id` names the notice: a site that writes a new one gives it a new id, and a reader
 * who dismissed the last one sees it. The server renders every notice, and the page drops a
 * dismissed one once it has hydrated; `bannerScript` keeps it from showing before that. Where
 * storage is refused, it is dismissed until the page is loaded again.
 */
export function useBanner(id: string): {
  dismissed: boolean
  dismiss: () => void
} {
  const preference = useMemo(() => createPreference(keyOf(id)), [id])
  const [kept, keep] = usePreference(preference)
  const [closed, setClosed] = useState<string>()
  const dismiss = useCallback(() => {
    keep(true)
    setClosed(id)
  }, [keep, id])
  return { dismissed: kept || closed === id, dismiss }
}

/**
 * A script for `<head>` that puts `data-banner-dismissed` on `<html>` before the first paint when
 * the reader has dismissed the notice: its styles then hide the strip the server wrote, which
 * would otherwise show until the page's scripts run.
 */
export function bannerScript(id: string): string {
  // No `<`: an id cannot end the script it is written in.
  const key = JSON.stringify(keyOf(id)).replaceAll("<", "\\u003c")
  return `(() => {
  try {
    if (localStorage.getItem(${key}) === "1") document.documentElement.dataset.bannerDismissed = ""
  } catch {}
})()`
}
