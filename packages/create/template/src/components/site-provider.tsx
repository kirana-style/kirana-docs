import type { ReactNode } from "react"
import { DocsProvider } from "@kirana-docs/react/provider"
import { useRouter } from "@tanstack/react-router"

import { NAV, PAGES } from "@/generated/content.gen"
import { loadSearch, search } from "@/lib/search"

import { site } from "../../site.config.ts"
import { SiteLink } from "./site-link"

/** What the docs components need from this site: its pages, its links and its search. */
export function SiteProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  return (
    <DocsProvider
      value={{
        Link: SiteLink,
        navigate: (href) => void router.navigate({ href }),
        nav: NAV,
        pages: PAGES,
        search,
        loadSearch,
        site: { url: site.url, name: site.name },
        editUrl: site.editUrl,
      }}
    >
      {children}
    </DocsProvider>
  )
}
