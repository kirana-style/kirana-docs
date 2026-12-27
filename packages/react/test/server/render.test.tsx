/**
 * The package on a server, where a docs site is rendered first: no document, no window, no
 * storage. Everything renders, in the state a page then starts from.
 */
import type { ReactNode } from "react"
import { renderToString } from "react-dom/server"
import { extensions } from "@kirana-docs/core/markdown"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { expect, it } from "vite-plus/test"

import { useCopy } from "../../src/code.ts"
import { DocsDocument, usePage } from "../../src/document.tsx"
import { useActiveHeading, useHeadingMark } from "../../src/headings.ts"
import { useBannerOffset, useSidebarCollapse } from "../../src/layout.ts"
import {
  useBranch,
  useRowPlate,
  useScrollMemory,
  useTabPlate,
} from "../../src/navigation.ts"
import { usePageMarkdown } from "../../src/page-markdown.ts"
import { usePreference, widePreference } from "../../src/preferences.ts"
import { DocsProvider } from "../../src/provider.tsx"
import { useSearch, useSearchHotkey } from "../../src/search.ts"
import { useTabs } from "../../src/tabs.ts"
import { ThemeProvider, useTheme, useThemeHotkey } from "../../src/theme.tsx"
import { config } from "../fixtures.tsx"

const docs = (node: ReactNode) =>
  renderToString(<DocsProvider value={config()}>{node}</DocsProvider>)

it("has no page to read here", () => {
  expect(typeof document).toBe("undefined")
  expect(typeof window).toBe("undefined")
})

it("renders the colour mode the server was given", () => {
  function Mode() {
    // A key is listened for in the browser alone.
    useThemeHotkey()
    return <output>{useTheme().mode}</output>
  }
  expect(
    renderToString(
      <ThemeProvider defaultMode="dark" cookie="theme">
        <Mode />
      </ThemeProvider>
    )
  ).toBe("<output>dark</output>")
})

it("renders a reader's choices off, and no heading as the one they are at", () => {
  function Layout() {
    const [wide] = usePreference(widePreference)
    const active = useActiveHeading([{ id: "one" }])
    const { list, mark } = useHeadingMark<HTMLElement, HTMLElement>(active)
    return (
      <main data-wide={wide}>
        <output>{active ?? "none"}</output>
        <nav ref={list}>
          <i ref={mark} />
        </nav>
      </main>
    )
  }
  // The mark is placed in the browser alone: nothing says where it is here.
  expect(renderToString(<Layout />)).toBe(
    '<main data-wide="false"><output>none</output><nav><i></i></nav></main>'
  )
  // A write before any page exists has nowhere to go, and is not a failure the reader sees.
  expect(widePreference.read()).toBe(false)
})

it("renders the sidebar's branch with the page it holds, and a scroller with nothing to return to", () => {
  function Sidebar() {
    const [open] = useBranch(
      { label: "Frameworks", items: [{ title: "React", href: "/docs/react" }] },
      "/docs/react"
    )
    // The plate is placed in the browser alone.
    const { list, plate } = useRowPlate<HTMLDivElement, HTMLElement>(
      "/docs/react"
    )
    useTabPlate("learn")
    // Open on the server, and the strip's height known in the browser alone.
    const { collapsed } = useSidebarCollapse()
    const { frame } = useBannerOffset<HTMLElement>()
    return (
      <nav ref={useScrollMemory("sidebar")} data-open={open}>
        <div ref={list}>
          <i ref={plate} />
        </div>
        <b ref={frame} data-collapsed={collapsed} />
      </nav>
    )
  }
  expect(renderToString(<Sidebar />)).toBe(
    '<nav data-open="true"><div><i></i></div><b data-collapsed="false"></b></nav>'
  )
})

it("renders search closed, with nothing asked for, and a page's twin by its address", () => {
  function Bar() {
    useSearchHotkey(() => {})
    const search = useSearch(false)
    const markdown = usePageMarkdown("/docs")
    return (
      <a href={markdown.url} data-copied={markdown.copied}>
        {search.groups.length} groups for “{search.query}”
      </a>
    )
  }
  expect(docs(<Bar />)).toBe(
    '<a href="https://docs.example/docs/index.md" data-copied="false">0<!-- --> groups for “<!-- -->”</a>'
  )
})

it("renders a copy button as not yet pressed", () => {
  function Copy() {
    const { copied, failed } = useCopy()
    return <button data-copied={copied} data-failed={failed} />
  }
  expect(renderToString(<Copy />)).toBe(
    '<button data-copied="false" data-failed="false"></button>'
  )
})

it("renders a group of tabs open at its first, whatever the address will say", () => {
  function Group() {
    const { value } = useTabs([{ slug: "npm" }, { slug: "pnpm" }])
    return <b>{value}</b>
  }
  expect(renderToString(<Group />)).toBe("<b>npm</b>")
})

it("renders a page's document, its directives included", () => {
  function Badge({ label }: { label: string }) {
    return (
      <strong>
        {label} on {usePage()?.title}
      </strong>
    )
  }
  const markup = renderToString(
    <DocsDocument
      document={parseMarkdown('# Tokens\n\n<!-- ::badge label="New" -->\n', {
        extensions,
      })}
      directives={{ badge: Badge }}
      page={{
        href: "/docs/tokens",
        title: "Tokens",
        description: "",
        section: "styling",
        order: 1,
      }}
    />
  )
  expect(markup).toContain('<h1 id="tokens">Tokens</h1>')
  expect(markup).toContain("<strong>New<!-- --> on <!-- -->Tokens</strong>")
})
