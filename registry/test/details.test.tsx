import { extensions } from "@kirana-docs/core/markdown"
import { DocsDocument } from "@kirana-docs/react/document"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { afterEach, expect, it } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import { Details, detailsDirectives } from "@/components/docs/details"
import { proseComponents } from "@/components/docs/prose"
import { Docs, contrast, mount, reducedDurations, touchSize } from "./page.tsx"

/** A page's Markdown, parsed as the engine parses it and drawn as a docs page draws it. */
function Written({ lines }: { lines: string[] }) {
  return (
    <Docs>
      <article style={{ maxWidth: 736, padding: 20 }}>
        <DocsDocument
          document={parseMarkdown(lines.join("\n"), { extensions })}
          components={proseComponents}
          directives={detailsDirectives}
        />
      </article>
    </Docs>
  )
}

const BLOCK = [
  "Before.",
  "",
  "<!-- ::start:details -->",
  "**Why the order matters**",
  "",
  "The text that is folded.",
  "",
  "### A heading inside",
  "",
  "And more.",
  "<!-- ::end:details -->",
  "",
  "[To the heading](#a-heading-inside)",
]
const OPEN = [
  "<!-- ::start:details open -->",
  "### What `ui add` writes",
  "",
  "The text.",
  "<!-- ::end:details -->",
]

const details = () => document.querySelector("details")!
const summary = () => document.querySelector("summary")!
const folded = () => details().querySelector("p")!
const style = (element: Element) => getComputedStyle(element)
const box = (element: Element) => element.getBoundingClientRect()

const start = location.href
afterEach(() => window.history.replaceState(null, "", start))

it("folds the block under its first line, and opens from the keyboard", async () => {
  await mount(<Written lines={BLOCK} />)
  expect(summary().textContent).toBe("Why the order matters")
  expect(details().open).toBe(false)
  expect(folded().checkVisibility()).toBe(false)
  await userEvent.tab()
  expect(document.activeElement).toBe(summary())
  expect(style(summary()).outlineStyle).not.toBe("none")
  await userEvent.keyboard("{Enter}")
  expect(details().open).toBe(true)
  expect(folded().textContent).toBe("The text that is folded.")
  // Its text starts under the title, and the last part has room under it.
  const title = summary().querySelector("span")!
  expect(box(folded()).left).toBe(box(title).left)
  expect(
    box(details()).bottom -
      box([...details().querySelectorAll("p")].at(-1)!).bottom
  ).toBe(17)
  await userEvent.keyboard(" ")
  expect(details().open).toBe(false)
  expect(touchSize(summary()).height).toContain("2.75rem")
  expect(reducedDurations(summary().querySelector("svg")!)).toEqual(["0s"])
})

it("starts open when it is told to, a heading as its title kept as one", async () => {
  await mount(<Written lines={OPEN} />)
  expect(details().open).toBe(true)
  const heading = summary().querySelector("h3")!
  // The page's table of contents leads to it by its id.
  expect(heading.id).toBe("what-ui-add-writes")
  expect(heading.textContent).toBe("What ui add writes")
  // The title is what folds the block, so there is no link in it.
  expect(summary().querySelector("a")).toBeNull()
})

it("opens for a link to a heading inside it", async () => {
  await mount(<Written lines={BLOCK} />)
  await userEvent.click(
    [...document.querySelectorAll("article a")].find(
      (link) => link.textContent === "To the heading"
    )!
  )
  expect(details().open).toBe(true)
  expect(document.getElementById("a-heading-inside")!.checkVisibility()).toBe(
    true
  )
})

it("opens for the address, where the browser goes there itself", async () => {
  await mount(<Written lines={BLOCK} />)
  location.hash = "a-heading-inside"
  await expect.poll(() => details().open).toBe(true)
})

it("has a word for a title where the block starts with none", async () => {
  await mount(
    <Docs>
      <Details>
        <p>Text.</p>
      </Details>
      <Details label="Einzelheiten">
        <p>Text.</p>
      </Details>
    </Docs>
  )
  expect(
    [...document.querySelectorAll("summary")].map((each) => each.textContent)
  ).toEqual(["Details", "Einzelheiten"])
})

it("runs from the right where the page does", async () => {
  document.documentElement.dir = "rtl"
  await mount(<Written lines={BLOCK} />)
  const mark = summary().querySelector("svg")!
  expect(box(mark).left).toBeGreaterThan(
    box(summary().querySelector("span")!).right - 1
  )
  expect(style(mark).rotate).toBe("180deg")
  await userEvent.click(summary())
  await expect.poll(() => style(mark).rotate).toBe("90deg")
})

it("fits a phone, readable by day and by night", async () => {
  await browser.viewport(390, 800)
  await mount(
    <Written
      lines={[
        "<!-- ::start:details open -->",
        "**AVeryLongTitleThatHasNoPlaceToBreakAtAllInsideItOnAPhone and then some**",
        "",
        "The text.",
        "<!-- ::end:details -->",
      ]}
    />
  )
  expect(document.documentElement.scrollWidth).toBe(390)
  expect(box(details()).width).toBe(350)
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const part of [summary().querySelector("span")!, folded()])
      await expect
        .poll(() => contrast(part, details()), { message: scheme })
        .toBeGreaterThanOrEqual(4.5)
  }
})
