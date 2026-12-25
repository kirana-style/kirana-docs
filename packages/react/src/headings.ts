import { useEffect, useState } from "react"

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
