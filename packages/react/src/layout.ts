import { useEffect, useRef } from "react"
import type { RefObject } from "react"

import { typing } from "./keys.ts"
import { collapsedPreference, usePreference } from "./preferences.ts"

/**
 * Whether the docs sidebar is folded to a rail: a reader's choice, kept between visits and shared
 * between tabs, changed by `toggle` and by Ctrl+B or ⌘B from anywhere a reader is not typing. Off
 * on the server and until the page has hydrated. For one layout on a page; another passes `false`.
 */
export function useSidebarCollapse(hotkey = true): {
  collapsed: boolean
  toggle: () => void
} {
  const [collapsed, setCollapsed] = usePreference(collapsedPreference)

  useEffect(() => {
    if (!hotkey) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "b" || event.repeat) return
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey)
        return
      if (typing(event.target)) return
      event.preventDefault()
      // Read when the key is pressed: another tab may have changed it since the last render.
      collapsedPreference.write(!collapsedPreference.read())
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [hotkey])

  return { collapsed, toggle: () => setCollapsed(!collapsed) }
}

/**
 * How much of a strip above a sticky bar is still on screen, for what stands under the bar: a
 * sidebar as tall as the screen less the bar is that much too tall until the strip has scrolled
 * away, and its foot is then off the screen. The frame puts `frame` on the element whose styles
 * read the length, and `banner` on the strip; the length is written on the frame as the custom
 * property `--docs-banner`, in pixels, as the page scrolls and when the strip changes size.
 * Nothing is written while there is no strip.
 */
export function useBannerOffset<
  Frame extends HTMLElement = HTMLElement,
  Banner extends HTMLElement = HTMLElement,
>(): {
  readonly frame: RefObject<Frame | null>
  readonly banner: RefObject<Banner | null>
} {
  const frame = useRef<Frame>(null)
  const banner = useRef<Banner>(null)

  useEffect(() => {
    const strip = banner.current
    const root = frame.current
    if (!strip || !root) return
    const update = () =>
      root.style.setProperty(
        "--docs-banner",
        `${Math.max(0, strip.offsetHeight - window.scrollY)}px`
      )
    update()
    const observer = new ResizeObserver(update)
    observer.observe(strip)
    window.addEventListener("scroll", update, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", update)
      root.style.removeProperty("--docs-banner")
    }
  })

  return { frame, banner }
}
