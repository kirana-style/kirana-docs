import { extensions } from "@kirana-docs/core/markdown"
import type { NavGroup, PageMeta } from "@kirana-docs/core/types"
import { DocsDocument } from "@kirana-docs/react/document"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { expect, it } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import {
  ComponentsList,
  componentsListDirectives,
} from "@/components/docs/components-list"
import { proseComponents } from "@/components/docs/prose"
import { Docs, contrast, mount } from "./page.tsx"

const NAMES = [
  "Accordion",
  "Alert",
  "Button",
  "Calendar",
  "Dialog",
  "Input",
  "Select",
]

const NAV: readonly NavGroup[] = [
  {
    slug: "components",
    label: "Components",
    items: [
      { title: "Components", href: "/docs/components" },
      ...NAMES.map((title) => ({
        title,
        href: `/docs/components/${title.toLowerCase()}`,
        ...(title === "Calendar" || title === "Select" ? { new: true } : {}),
      })),
    ],
  },
  {
    slug: "blocks",
    label: "Blocks",
    items: [{ title: "Sign in", href: "/docs/blocks/sign-in" }],
  },
]

const INDEX: PageMeta = {
  href: "/docs/components",
  title: "Components",
  description: "Every component.",
  section: "components",
  order: 0,
}

/** A page's Markdown, parsed as the engine parses it and drawn as a docs page draws it. */
function Written({ lines, page }: { lines: string[]; page?: PageMeta }) {
  return (
    <Docs value={{ nav: NAV }}>
      <article style={{ maxWidth: 736, padding: 20 }}>
        <DocsDocument
          document={parseMarkdown(lines.join("\n"), { extensions })}
          components={proseComponents}
          directives={componentsListDirectives}
          {...(page ? { page } : {})}
        />
      </article>
    </Docs>
  )
}

const links = () => [...document.querySelectorAll<HTMLElement>("article a")]
const style = (element: Element) => getComputedStyle(element)
const box = (element: Element) => element.getBoundingClientRect()

it("lists the pages of the section it is on, as a list of links, with a mark on a new one", async () => {
  await browser.viewport(1280, 800)
  await mount(<Written lines={["<!-- ::components-list -->"]} page={INDEX} />)
  // The index the list is on is not a component.
  expect(links().map((link) => link.getAttribute("href"))).toEqual(
    NAMES.map((name) => `/docs/components/${name.toLowerCase()}`)
  )
  // A list to a screen reader, which says how many, with none of a list's own marks or indent.
  const list = document.querySelector("article ul")!
  expect(list.children).toHaveLength(NAMES.length)
  expect(style(list).listStyleType).toBe("none")
  expect(box(links()[0]!).left).toBe(box(list).left)

  // A new page says so in a word to a screen reader, and shows a ring to the eye.
  const calendar = links()[3]!
  expect(calendar.textContent).toBe("Calendar New")
  const mark = calendar.querySelector<HTMLElement>("[aria-hidden]")!
  expect(mark.title).toBe("New")
  expect(box(mark).width).toBe(8)
  expect(box(mark).left).toBeGreaterThan(
    box(calendar.firstChild!.parentElement!).left
  )
  expect(style(mark).boxShadow).not.toBe("none")
  expect(links()[0]!.querySelector("[aria-hidden]")).toBeNull()

  // Three to a row, read across.
  expect(box(links()[2]!).top).toBe(box(links()[0]!).top)
  expect(box(links()[3]!).top).toBeGreaterThan(box(links()[0]!).bottom)
})

it("lists the new pages alone, where the mark would say nothing", async () => {
  await mount(
    <Written
      lines={['<!-- ::components-list variant="new" -->']}
      page={INDEX}
    />
  )
  expect(links().map((link) => link.textContent)).toEqual([
    "Calendar",
    "Select",
  ])
  expect(document.querySelector("article [aria-hidden]")).toBeNull()
})

it("lists a section it is told, without the index it is told, in a site's own words", async () => {
  const { render } = await mount(
    <Written
      lines={['<!-- ::components-list section="blocks" -->']}
      page={INDEX}
    />
  )
  expect(links().map((link) => link.textContent)).toEqual(["Sign in"])

  render(
    <Docs value={{ nav: NAV }}>
      <article>
        <ComponentsList
          section="components"
          index="/docs/components/alert"
          fresh="Baru"
        />
      </article>
    </Docs>
  )
  expect(links().map((link) => link.textContent)).toEqual([
    "Components",
    "Accordion",
    "Button",
    "Calendar Baru",
    "Dialog",
    "Input",
    "Select Baru",
  ])
  expect(links()[3]!.querySelector<HTMLElement>("[aria-hidden]")!.title).toBe(
    "Baru"
  )
})

it("finds the index under the address the docs answer at", async () => {
  await mount(
    <Docs
      value={{
        basePath: "/guide",
        nav: [
          {
            slug: "parts",
            label: "Parts",
            items: [
              { title: "Parts", href: "/guide/parts" },
              { title: "Bar", href: "/guide/parts/bar" },
            ],
          },
        ],
      }}
    >
      <article>
        <ComponentsList section="parts" />
      </article>
    </Docs>
  )
  expect(links().map((link) => link.textContent)).toEqual(["Bar"])
})

it("draws nothing where there is nothing to list", async () => {
  const { render } = await mount(
    <Written lines={["<!-- ::components-list -->", "", "After."]} />
  )
  // No page, so no section of its own.
  expect(document.querySelector("article ul")).toBeNull()
  expect(document.querySelector("article")!.textContent).toBe("After.")
  // A section with no new page has no list of the new ones.
  render(
    <Written
      lines={['<!-- ::components-list section="blocks" variant="new" -->']}
    />
  )
  expect(document.querySelector("article ul")).toBeNull()
})

it("is worked from the keyboard, and underlined under the pointer", async () => {
  await mount(<Written lines={["<!-- ::components-list -->"]} page={INDEX} />)
  await userEvent.tab()
  expect(document.activeElement).toBe(links()[0])
  expect(style(links()[0]!).outlineStyle).not.toBe("none")
  await userEvent.tab()
  expect(document.activeElement).toBe(links()[1])
  expect(style(links()[2]!).textDecorationLine).toBe("none")
  await userEvent.hover(links()[2]!)
  await expect
    .poll(() => style(links()[2]!).textDecorationLine)
    .toBe("underline")
})

it("keeps a phone's page from scrolling sideways, and is readable by day and by night", async () => {
  await browser.viewport(390, 800)
  await mount(
    <Docs
      value={{
        nav: [
          {
            slug: "components",
            label: "Components",
            items: [
              ...NAV[0]!.items,
              {
                title: "NavigationMenuWithAVeryLongNameAndNoSpaces",
                href: "/docs/components/long",
                new: true,
              },
            ],
          },
        ],
      }}
    >
      <article style={{ maxWidth: 736, padding: 20 }}>
        <ComponentsList section="components" />
      </article>
    </Docs>
  )
  expect(document.documentElement.scrollWidth).toBe(390)
  // Two to a row on a phone, the names larger there for a finger.
  expect(box(links()[1]!).top).toBe(box(links()[0]!).top)
  expect(box(links()[2]!).top).toBeGreaterThan(box(links()[0]!).bottom)
  expect(style(links()[0]!).fontSize).toBe("18px")
  // A name longer than its column breaks in it, its mark kept beside it.
  const long = links().at(-1)!
  expect(box(long).right).toBeLessThanOrEqual(370)
  expect(box(long).height).toBeGreaterThan(box(links()[0]!).height)
  expect(box(long.querySelector("[aria-hidden]")!).width).toBe(8)
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    await expect
      .poll(() => contrast(links()[0]!), { message: scheme })
      .toBeGreaterThanOrEqual(4.5)
  }
})
