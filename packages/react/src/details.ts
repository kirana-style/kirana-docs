import { useEffect, useRef } from "react"
import type { ReactNode, RefObject } from "react"

import { isDrawn, partsOf } from "./content.ts"
import { useDrawnAs } from "./document.tsx"

const HEADINGS = ["h1", "h2", "h3", "h4", "h5", "h6"] as const

/**
 * A folded block's title, which is its first line: a line of bold text, or a heading, with the id
 * and the level it has on the page. In the content and not in an attribute, so it is read
 * wherever the Markdown is. A block that starts with neither has no title.
 */
export function useDetailsTitle(children: ReactNode): {
  title: ReactNode[] | undefined
  /** The heading it is, where it is one. */
  heading:
    | { tag: (typeof HEADINGS)[number]; id: string | undefined }
    | undefined
  /** The block without its title. */
  body: ReactNode[]
} {
  const drawnAs = useDrawnAs()
  const all = partsOf(children)
  const [first, ...body] = all
  const tag = HEADINGS.find((each) => isDrawn(drawnAs, first, each))
  if (tag && isDrawn(drawnAs, first, tag))
    return {
      title: partsOf(first.props.children),
      heading: { tag, id: first.props.id as string | undefined },
      body,
    }
  if (isDrawn(drawnAs, first, "p")) {
    const line = partsOf(first.props.children)
    const [bold] = line
    if (line.length === 1 && isDrawn(drawnAs, bold, "strong"))
      return {
        title: partsOf(bold.props.children),
        heading: undefined,
        body,
      }
  }
  return { title: undefined, heading: undefined, body: all }
}

/** What an address's fragment names, as a browser finds it: as written, then decoded. */
function targetOf(fragment: string): HTMLElement | null {
  const target = document.getElementById(fragment)
  if (target) return target
  try {
    return document.getElementById(decodeURIComponent(fragment))
  } catch {
    // Not an encoding (`#100%`): it names nothing else.
    return null
  }
}

/**
 * For a `<details>`: opens it when the reader goes to something inside it, its title included. A
 * browser opens one itself for an address it loads, and not every browser does; a router that
 * changes the address and scrolls by itself never asks it to. So it is opened on a press on a
 * link to it, before the page moves, and for the address the page has when it is drawn or changes
 * to, which is then scrolled to: it had no place while it was folded.
 */
export function useDetailsTarget(): RefObject<HTMLDetailsElement | null> {
  const ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const details = ref.current
    if (!details) return
    const reveal = (hash: string) => {
      const target = hash ? targetOf(hash.slice(1)) : null
      if (!target || details.open || !details.contains(target)) return undefined
      details.open = true
      return target
    }
    const toAddress = () => reveal(window.location.hash)?.scrollIntoView()
    const toLink = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>(
        "a[href]"
      )
      const here = window.location
      if (link?.origin === here.origin && link.pathname === here.pathname)
        reveal(link.hash)
    }
    toAddress()
    window.addEventListener("hashchange", toAddress)
    document.addEventListener("click", toLink, true)
    return () => {
      window.removeEventListener("hashchange", toAddress)
      document.removeEventListener("click", toLink, true)
    }
  }, [])
  return ref
}
