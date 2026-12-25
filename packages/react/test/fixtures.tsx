/** What the tests share on a page and on a server: search records and a docs configuration. */
import { search } from "@kirana-docs/core/search"
import type { SearchRecord } from "@kirana-docs/core/types"
import { vi } from "vite-plus/test"

import type { DocsConfig } from "../src/provider.tsx"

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
