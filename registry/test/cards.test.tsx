import { extensions } from "@kirana-docs/core/markdown"
import { DocsDocument } from "@kirana-docs/react/document"
import type { Directives } from "@kirana-docs/react/document"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { expect, it } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import { Cards, cardsDirectives } from "@/components/docs/cards"
import { proseComponents } from "@/components/docs/prose"
import { Docs, contrast, mount } from "./page.tsx"

const LIST = [
  "- [Installation](/docs/install): add the framework to a project, and write the first page.",
  "- [Theming](/docs/theming): the tokens, with [a link](/docs/tokens) in the text.",
  "- [Registry](https://example.org/ui): components on another site.",
  "- [Deploy](/docs/deploy)",
  "- Search: comes with the frame, with `⌘K` to open it.",
]

/** A page's Markdown, parsed as the engine parses it and drawn as a docs page draws it. */
function Written({
  lines = LIST,
  marker = "cards",
  directives = cardsDirectives,
}: {
  lines?: string[]
  marker?: string
  directives?: Directives
}) {
  return (
    <Docs>
      <article style={{ maxWidth: 736, padding: 20 }}>
        <DocsDocument
          document={parseMarkdown(
            [
              `<!-- ::start:${marker} -->`,
              ...lines,
              "<!-- ::end:cards -->",
            ].join("\n"),
            { extensions }
          )}
          components={proseComponents}
          directives={directives}
        />
      </article>
    </Docs>
  )
}

const items = () => [...document.querySelectorAll<HTMLElement>("article li")]
const cards = () => items().map((item) => item.firstElementChild!)
const texts = (card: Element) => [...card.children].map((e) => e.textContent)
const style = (element: Element) => getComputedStyle(element)
const box = (element: Element) => element.getBoundingClientRect()

it("draws each entry of the list as a card that is one link", async () => {
  await browser.viewport(1280, 800)
  await mount(<Written />)
  expect(document.querySelector("article ul")!.getAttribute("role")).toBe(
    "list"
  )
  expect(cards().map((card) => card.getAttribute("href"))).toEqual([
    "/docs/install",
    "/docs/theming",
    "https://example.org/ui",
    "/docs/deploy",
    null,
  ])
  const [install, theming, , deploy, search] = cards()
  expect(texts(install!)).toEqual([
    "Installation",
    "add the framework to a project, and write the first page.",
  ])
  // A link holds no other: the one in the text is its words.
  expect(theming!.querySelector("a")).toBeNull()
  expect(texts(theming!)[1]).toBe("the tokens, with a link in the text.")
  // An entry can be its title alone, or lead nowhere.
  expect(texts(deploy!)).toEqual(["Deploy"])
  expect(search!.tagName).toBe("DIV")
  // Two to a row, the cards of a row as tall as each other.
  expect(box(theming!).top).toBe(box(install!).top)
  expect(box(theming!).height).toBe(box(install!).height)
  expect(box(cards()[2]!).top).toBe(box(install!).bottom + 16)
})

it("marks a link that leaves the site, and has the app follow the others", async () => {
  const followed: string[] = []
  await mount(
    <Docs
      value={{
        Link: ({ href, sx, children }) => (
          <a
            href={href}
            sx={sx}
            onClick={(event) => {
              event.preventDefault()
              followed.push(href)
            }}
          >
            {children}
          </a>
        ),
      }}
    >
      <Cards>
        <ul>
          <li>
            <a href="/docs/one">One</a>
          </li>
          <li>
            <a href="//example.org/two">Two</a>
          </li>
        </ul>
      </Cards>
    </Docs>
  )
  const [one, two] = [...document.querySelectorAll<HTMLElement>("li a")]
  expect(one!.querySelector("svg")).toBeNull()
  expect(two!.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true")
  await userEvent.click(one!)
  two!.addEventListener("click", (event) => event.preventDefault())
  await userEvent.click(two!)
  expect(followed).toEqual(["/docs/one"])
})

it("draws a long list three to a row, and a site's own icon over a title", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Written
      marker={'cards columns="3"'}
      directives={{
        cards: (props: Parameters<typeof Cards>[0]) => (
          <Cards
            {...props}
            icon={(href) =>
              href === "/docs/install" ? <i data-icon="">i</i> : null
            }
          />
        ),
      }}
    />
  )
  const [first, second, third, fourth] = cards()
  expect(box(third!).top).toBe(box(first!).top)
  expect(box(second!).left - box(first!).right).toBe(12)
  expect(box(fourth!).top).toBeGreaterThan(box(first!).bottom)
  const icons = [...document.querySelectorAll("[data-icon]")]
  expect(icons).toHaveLength(1)
  expect(box(icons[0]!).bottom).toBeLessThanOrEqual(
    box(first!.children[1]!).top
  )
})

it("draws nothing for a block with no list", async () => {
  await mount(<Written lines={["Only text."]} />)
  expect(document.querySelector("article")!.textContent).toBe("")
})

it("is one stop for the keyboard for each card that leads somewhere", async () => {
  await mount(<Written />)
  const links = [...document.querySelectorAll("article a")]
  for (const link of links) {
    await userEvent.tab()
    expect(document.activeElement).toBe(link)
    expect(style(link).outlineStyle).not.toBe("none")
  }
  // A card that leads nowhere does not answer the pointer; one that is a link does.
  const [install, , , , search] = cards()
  const ground = style(search!).backgroundColor
  await userEvent.hover(search!)
  expect(style(search!).backgroundColor).toBe(ground)
  await userEvent.hover(install!)
  await expect.poll(() => style(install!).backgroundColor).not.toBe(ground)
})

it.each(["ltr", "rtl"])(
  "fits a phone, readable by day and by night (%s)",
  async (dir) => {
    document.documentElement.dir = dir
    await browser.viewport(390, 800)
    await mount(
      <Written
        lines={[
          ...LIST,
          "- [AVeryLongComponentNameThatHasNoPlaceToBreakAtAllInside](/docs/long): long",
        ]}
      />
    )
    expect(document.documentElement.scrollWidth).toBe(390)
    for (const card of cards()) {
      expect(box(card).width).toBe(350)
      expect(box(card).height).toBeGreaterThanOrEqual(44)
      const [title] = card.children
      expect(
        dir === "rtl"
          ? box(card).right - box(title!).right
          : box(title!).left - box(card).left
      ).toBe(25)
    }
    for (const scheme of ["light", "dark"]) {
      document.documentElement.style.colorScheme = scheme
      for (const card of cards())
        for (const part of card.children)
          await expect
            .poll(() => contrast(part, card), { message: scheme })
            .toBeGreaterThanOrEqual(4.5)
    }
  }
)
