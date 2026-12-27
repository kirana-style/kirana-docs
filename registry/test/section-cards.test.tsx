import { extensions } from "@kirana-docs/core/markdown"
import type { NavGroup, PageMeta } from "@kirana-docs/core/types"
import { DocsDocument } from "@kirana-docs/react/document"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { expect, it } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import { proseComponents } from "@/components/docs/prose"
import {
  SectionCards,
  sectionCardsDirectives,
} from "@/components/docs/section-cards"
import { Docs, contrast, mount } from "./page.tsx"

const NAV: readonly NavGroup[] = [
  {
    slug: "patterns",
    label: "Patterns",
    items: [
      { title: "Patterns", href: "/docs/patterns" },
      { title: "Chat", href: "/docs/patterns/chat" },
      { title: "Prompt input", href: "/docs/patterns/prompt-input" },
      {
        label: "Messages",
        items: [
          { title: "Message", href: "/docs/patterns/message" },
          { title: "Sources", href: "/docs/patterns/sources" },
          { title: "Reasoning", href: "/docs/patterns/reasoning" },
        ],
      },
    ],
  },
  {
    slug: "guides",
    label: "Guides",
    items: [{ title: "Theming", href: "/docs/guides/theming" }],
  },
]

const meta = (
  href: string,
  section: string,
  description: string
): PageMeta => ({ href, title: href, description, section, order: 1 })

const PAGES: readonly PageMeta[] = [
  meta("/docs/patterns", "patterns", "Every pattern."),
  meta("/docs/patterns/chat", "patterns", "A whole conversation."),
  meta(
    "/docs/patterns/prompt-input",
    "patterns",
    "Where a reader writes: a field that grows with its text, with the files and the tools beside it."
  ),
  meta("/docs/patterns/message", "patterns", "One turn."),
  meta("/docs/patterns/sources", "patterns", ""),
  meta("/docs/patterns/reasoning", "patterns", "What was thought."),
  meta("/docs/guides/theming", "guides", "The tokens."),
]

/** A page's Markdown, parsed as the engine parses it and drawn as a docs page draws it. */
function Written({ lines, page }: { lines: string[]; page?: PageMeta }) {
  return (
    <Docs value={{ nav: NAV, pages: PAGES }}>
      <article style={{ maxWidth: 736, padding: 20 }}>
        <DocsDocument
          document={parseMarkdown(lines.join("\n"), { extensions })}
          components={proseComponents}
          directives={sectionCardsDirectives}
          {...(page ? { page } : {})}
        />
      </article>
    </Docs>
  )
}

const cards = () => [...document.querySelectorAll<HTMLElement>("article a")]
const style = (element: Element) => getComputedStyle(element)
const box = (element: Element) => element.getBoundingClientRect()

it("lists a section's pages but its index, each a card that is the page's link", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Written lines={['<!-- ::section-cards section="patterns" -->']} />
  )
  // The branch's pages are among them, in the sidebar's order; the index is not.
  expect(cards().map((card) => card.getAttribute("href"))).toEqual([
    "/docs/patterns/chat",
    "/docs/patterns/prompt-input",
    "/docs/patterns/message",
    "/docs/patterns/sources",
    "/docs/patterns/reasoning",
  ])
  const [chat, , , sources] = cards()
  expect([...chat!.children].map((part) => part.textContent)).toEqual([
    "Chat",
    "A whole conversation.",
  ])
  // The name is heavier than what the page is about, which is quieter.
  const [title, description] = [...chat!.children]
  expect(Number(style(title!).fontWeight)).toBeGreaterThan(
    Number(style(description!).fontWeight)
  )
  expect(style(description!).color).not.toBe(style(title!).color)
  // A page that says nothing about itself is its name alone.
  expect([...sources!.children].map((part) => part.textContent)).toEqual([
    "Sources",
  ])
  // Two to a row, the cards of a row as tall as each other.
  expect(box(cards()[1]!).top).toBe(box(chat!).top)
  expect(box(cards()[1]!).left).toBeGreaterThan(box(chat!).right)
  expect(box(cards()[1]!).height).toBe(box(chat!).height)
  expect(box(cards()[2]!).top).toBeGreaterThan(box(chat!).bottom)
  // A frame on the page's ground, every side the same line.
  expect(style(chat!).backgroundColor).toBe(
    style(document.documentElement).backgroundColor
  )
  for (const side of ["Top", "Right", "Bottom", "Left"] as const) {
    expect(style(chat!)[`border${side}Width`]).toBe("1px")
    expect(style(chat!)[`border${side}Style`]).toBe("solid")
    expect(style(chat!)[`border${side}Color`]).toBe(style(chat!).borderTopColor)
  }
})

it("lists the page's own section where none is named, and nothing for one the site lacks", async () => {
  const { render } = await mount(
    <Written
      lines={["<!-- ::section-cards -->"]}
      page={meta("/docs/guides", "guides", "")}
    />
  )
  expect(cards().map((card) => card.textContent)).toEqual([
    "ThemingThe tokens.",
  ])
  render(
    <Written
      lines={['<!-- ::section-cards section="gone" -->', "", "After."]}
    />
  )
  expect(cards()).toHaveLength(0)
  expect(document.querySelector("article")!.textContent).toBe("After.")
  // Outside a docs page, with no section named, there is none to list.
  render(<Written lines={["<!-- ::section-cards -->"]} />)
  expect(cards()).toHaveLength(0)
})

it("leaves out the index it is told, under the address the docs answer at", async () => {
  await mount(
    <Docs
      value={{
        basePath: "/guide",
        nav: [
          {
            slug: "start",
            label: "Start",
            items: [
              { title: "Start", href: "/guide/start" },
              { title: "Install", href: "/guide/install" },
              { title: "Overview", href: "/guide/overview" },
            ],
          },
        ],
      }}
    >
      <article>
        <SectionCards section="start" />
        <SectionCards section="start" index="/guide/overview" />
      </article>
    </Docs>
  )
  expect(cards().map((card) => card.textContent)).toEqual([
    "Install",
    "Overview",
    "Start",
    "Install",
  ])
})

it("draws a long list three to a row, closer together", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Written
      lines={['<!-- ::section-cards section="patterns" columns="3" -->']}
    />
  )
  const [first, second, third, fourth] = cards()
  expect(box(third!).top).toBe(box(first!).top)
  expect(box(fourth!).top).toBeGreaterThan(box(first!).bottom)
  expect(box(second!).left - box(first!).right).toBe(12)
  expect(style(first!).paddingTop).toBe("16px")
  // On a tablet two to a row, on a phone one.
  await browser.viewport(800, 800)
  await expect.poll(() => box(third!).top).toBeGreaterThan(box(first!).bottom)
  expect(box(second!).top).toBe(box(first!).top)
  await browser.viewport(390, 800)
  await expect.poll(() => box(second!).top).toBeGreaterThan(box(first!).bottom)
})

it("is one stop each for the keyboard, with the focus seen, and answers the pointer", async () => {
  await mount(
    <Written lines={['<!-- ::section-cards section="patterns" -->']} />
  )
  const [chat, prompt] = cards()
  await userEvent.tab()
  expect(document.activeElement).toBe(chat)
  expect(style(chat!).outlineStyle).not.toBe("none")
  await userEvent.tab()
  expect(document.activeElement).toBe(prompt)
  // Under the pointer a card is tinted, and its description is as dark as its name.
  const hovered = cards()[2]!
  const [name, about] = [...hovered.children]
  const resting = style(hovered).backgroundColor
  expect(style(about!).color).not.toBe(style(name!).color)
  await userEvent.hover(hovered)
  await expect.poll(() => style(hovered).backgroundColor).not.toBe(resting)
  await expect.poll(() => style(about!).color).toBe(style(name!).color)
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    await expect
      .poll(() => contrast(about!, hovered), { message: scheme })
      .toBeGreaterThanOrEqual(4.5)
  }
  // A card is not underlined: the whole card is the link.
  expect(style(chat!).textDecorationLine).toBe("none")
})

it("keeps a phone's page from scrolling sideways, and is readable by day and by night", async () => {
  await browser.viewport(390, 800)
  await mount(
    <Docs
      value={{
        nav: [
          {
            slug: "patterns",
            label: "Patterns",
            items: [
              ...NAV[0]!.items,
              {
                title: "AVeryLongComponentNameThatHasNoPlaceToBreakAtAllInside",
                href: "/docs/patterns/long",
              },
            ],
          },
        ],
        pages: PAGES,
      }}
    >
      <article style={{ maxWidth: 736, padding: 20 }}>
        <SectionCards section="patterns" columns="3" />
      </article>
    </Docs>
  )
  expect(document.documentElement.scrollWidth).toBe(390)
  // One to a row, each the text's width, and a finger's height at the least.
  for (const card of cards()) {
    expect(box(card).width).toBe(350)
    expect(box(card).height).toBeGreaterThanOrEqual(44)
  }
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const card of cards().slice(0, 2))
      for (const part of card.children)
        await expect
          .poll(() => contrast(part, card), {
            message: `${scheme}: ${part.textContent}`,
          })
          .toBeGreaterThanOrEqual(4.5)
  }
})
