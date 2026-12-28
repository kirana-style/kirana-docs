/**
 * What a page that failed to load shows. After you publish a new version, a page a reader already
 * had open asks for files of the old one: that page is loaded again, once, from the new version.
 */
import { useEffect, useState } from "react"
import { isStaleBuildError, reloadOnce } from "@kirana-docs/core/stale-build"
import { ErrorComponent, useRouter } from "@tanstack/react-router"
import type { ErrorComponentProps } from "@tanstack/react-router"

export function RouteError(props: ErrorComponentProps) {
  const router = useRouter()
  const stale = isStaleBuildError(props.error)
  const [shown, setShown] = useState(!stale)

  useEffect(() => {
    if (!stale) return
    // Where the reader was going: the address has not changed yet when a page fails to load.
    const destination = new URL(
      router.latestLocation.href,
      window.location.origin
    ).href
    const reloaded = reloadOnce({
      href: destination,
      reload: () => window.location.assign(destination),
      storage: window.sessionStorage,
      now: () => Date.now(),
    })
    if (!reloaded) setShown(true)
  }, [stale, router])

  return shown ? <ErrorComponent {...props} /> : null
}
