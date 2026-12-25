/** What every test shares: a page to mount on, cleared between tests, and a docs configuration. */
import type { ReactNode } from "react"
import { createRoot } from "react-dom/client"
import { search } from "@kirana-docs/core/search"
import type { SearchRecord } from "@kirana-docs/core/types"
import { afterEach, vi } from "vite-plus/test"

import type { DocsConfig } from "../src/provider.tsx"

const mounted: (() => void)[] = []

afterEach(() => {
  for (const unmount of mounted.splice(0)) unmount()
  document.body.replaceChildren()
  window.scrollTo(0, 0)
  localStorage.clear()
  vi.restoreAllMocks()
})

/** Renders into a new element of the page; unmounted when the test ends. */
export function mount(node: ReactNode) {
  const container = document.createElement("div")
  document.body.append(container)
  const root = createRoot(container)
  root.render(node)
  let live = true
  const unmount = () => {
    if (live) root.unmount()
    live = false
  }
  mounted.push(unmount)
  return {
    container,
    render: (next: ReactNode) => root.render(next),
    unmount,
  }
}

export const RECORDS: readonly SearchRecord[] = [
  {
    id: "/docs/tokens",
    href: "/docs/tokens",
    page: "Tokens",
    section: "styling",
    text: "Name a design decision once.",
  },
  {
    id: "/docs/tokens#themes",
    href: "/docs/tokens#themes",
    page: "Tokens",
    section: "styling",
    heading: "Themes",
    text: "A theme gives tokens other values.",
  },
  {
    id: "/docs/install",
    href: "/docs/install",
    page: "Installation",
    section: "start",
    text: "Install the package, then add tokens to a file.",
  },
  {
    id: "/docs/cli",
    href: "/docs/cli",
    page: "The command",
    section: "reference",
    text: "It prints the tokens a project has.",
  },
]

/** A docs configuration over `RECORDS`; `navigate` is a spy. */
export function config(overrides: Partial<DocsConfig> = {}): DocsConfig {
  return {
    Link: ({ href, children }) => <a href={href}>{children}</a>,
    navigate: vi.fn(),
    nav: [
      { slug: "start", label: "Get started", items: [] },
      { slug: "styling", label: "Styling", items: [] },
    ],
    pages: [],
    search: (query) => search(RECORDS, query),
    site: { url: "https://docs.example", name: "Example" },
    ...overrides,
  }
}
