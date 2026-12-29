/**
 * The page a document is of. On its own, so an entry that only asks which page it is on
 * (`components`, `matrix`) does not bring the Markdown renderer into a page that draws none.
 */
import { createContext, useContext } from "react"
import type { PageMeta } from "@kirana-docs/core/types"

export const Page = createContext<PageMeta | undefined>(undefined)

/** The docs page being rendered, for what is drawn inside it; undefined outside one (a blog post). */
export function usePage(): PageMeta | undefined {
  return useContext(Page)
}
