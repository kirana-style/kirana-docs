/**
 * What a docs frame needs from the app, handed down once: how to render a link and how to
 * navigate (the app's router decides what a docs address maps to), the generated navigation and
 * pages, how to search, and where the site is served. The hooks here read nothing else from the
 * app, and neither does a frame.
 */
import { createContext, useContext } from "react"
import type { ComponentProps, ComponentType, ReactNode } from "react"
import type { SearchHit } from "@kirana-docs/core/search"
import type { NavGroup, PageMeta } from "@kirana-docs/core/types"
import type { Sx } from "@kirana-style/core"

/** The app's link: an anchor its router follows without a page load, styled by `sx`. */
export type LinkComponent = ComponentType<
  {
    href: string
    sx?: Sx
    children?: ReactNode
  } & Omit<ComponentProps<"a">, "href" | "sx" | "children">
>

export type DocsConfig = {
  Link: LinkComponent
  /** Client-side navigation to a docs address, hash included. */
  navigate: (href: string) => void
  /** The generated navigation and pages (`NAV` and `PAGES` of the manifest). */
  nav: readonly NavGroup[]
  pages: readonly PageMeta[]
  /** Ranks the site's search records against a query; none until `loadSearch` resolves. */
  search: (query: string) => readonly SearchHit[]
  /**
   * Loads what `search` reads, when a site keeps its records out of the first page load. Search
   * calls it when it opens and renders again once it settles.
   */
  loadSearch?: () => Promise<unknown>
  /** Where the site is served, for a page's Markdown twin, and what it documents. */
  site: { url: string; name: string }
  /** The address the docs answer under. Default `/docs`. */
  basePath?: string
  /**
   * Where a page's source is edited (`editHref`, `source.ts`): the address of the app's root in
   * the repository's editor, `https://github.com/acme/site/edit/main/apps/docs`, which the page's
   * `file` is added to; or a page's own address, none for a page nobody edits by hand.
   */
  editUrl?: string | ((page: PageMeta) => string | undefined)
}

const Context = createContext<DocsConfig | null>(null)

export function DocsProvider({
  value,
  children,
}: {
  value: DocsConfig
  children: ReactNode
}) {
  return <Context value={value}>{children}</Context>
}

/** The app's configuration; outside `<DocsProvider>` it stops, saying what is missing. */
export function useDocs(): DocsConfig {
  const value = useContext(Context)
  if (!value)
    throw new Error("@kirana-docs/react: wrap the docs in <DocsProvider>")
  return value
}
