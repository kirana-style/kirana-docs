import { extensions } from "@kirana-docs/core/markdown"
import { DocsDocument } from "@kirana-docs/react/document"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { afterEach, expect, it } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import { tabsComponents, tabsDirectives } from "@/components/docs/markdown-tabs"
import { proseComponents, proseDirectives } from "@/components/docs/prose"
import { Docs, contrast, mount } from "./page.tsx"

/** A page's Markdown, parsed as the engine parses it and drawn as a docs page draws it. */
function Written({ lines }: { lines: string[] }) {
  return (
    <Docs>
      <article style={{ maxWidth: 736, padding: 20 }}>
        <DocsDocument
          document={parseMarkdown(lines.join("\n"), { extensions })}
          components={{ ...proseComponents, ...tabsComponents }}
          directives={{ ...proseDirectives, ...tabsDirectives }}
        />
      </article>
    </Docs>
  )
}

const MANAGERS = (kind = "") => [
  `<!-- ::start:tabs${kind} -->`,
  "",
  "## npm",
  "",
  "Run `npm install`.",
  "",
  "## pnpm",
  "",
  "Run `pnpm add`.",
  "",
  "## Bun",
  "",
  "Run `bun add`.",
  "",
  "<!-- ::end:tabs -->",
]

const all = (selector: string) => [
  ...document.querySelectorAll<HTMLElement>(selector),
]
const style = (element: Element) => getComputedStyle(element)
const box = (element: Element) => element.getBoundingClientRect()
const tabs = () => all('[role="tab"]')
const panels = () => all('[role="tabpanel"]')
const shown = (list: HTMLElement[]) =>
  list
    .filter((panel) => box(panel).height > 0)
    .map((panel) => panel.textContent)
const named = () => new URLSearchParams(location.search).get("tab")

const start = location.href
afterEach(() => window.history.replaceState(null, "", start))

it("makes a block's headings tabs, with every panel in the page and one shown", async () => {
  await mount(<Written lines={[...MANAGERS(), "", "After the tabs."]} />)
  expect(tabs().map((tab) => tab.textContent)).toEqual(["npm", "pnpm", "Bun"])
  // The headings are the tabs now: none is left as a heading in a panel.
  expect(document.querySelector("h2")).toBeNull()
  expect(tabs().map((tab) => tab.getAttribute("aria-selected"))).toEqual([
    "true",
    "false",
    "false",
  ])
  // Search and the page's Markdown read every panel; a reader sees the open one.
  expect(panels().map((panel) => panel.textContent)).toEqual([
    "Run npm install.",
    "Run pnpm add.",
    "Run bun add.",
  ])
  expect(shown(panels())).toEqual(["Run npm install."])
  // Each panel is named by its tab.
  for (const [index, panel] of panels().entries())
    expect(panel.getAttribute("aria-labelledby")).toBe(tabs()[index]!.id)

  await userEvent.click(tabs()[1]!)
  await expect.poll(() => shown(panels())).toEqual(["Run pnpm add."])
  expect(tabs()[1]!.getAttribute("aria-selected")).toBe("true")
  // The address says which, so a link to the page opens the same tab.
  expect(named()).toBe("pnpm")
})

it("opens the tab the address names", async () => {
  const url = new URL(location.href)
  url.searchParams.set("tab", "bun")
  window.history.replaceState(window.history.state, "", url)
  await mount(<Written lines={MANAGERS()} />)
  await expect.poll(() => shown(panels())).toEqual(["Run bun add."])
  expect(tabs()[2]!.getAttribute("aria-selected")).toBe("true")
})

it("is worked from the keyboard: one stop for the row, the arrows between tabs", async () => {
  await mount(<Written lines={[...MANAGERS(), "", "[After](/docs/after)"]} />)
  await userEvent.tab()
  expect(document.activeElement).toBe(tabs()[0])
  await userEvent.keyboard("{ArrowRight}")
  await expect.poll(() => document.activeElement).toBe(tabs()[1])
  await userEvent.keyboard("{Enter}")
  await expect.poll(() => shown(panels())).toEqual(["Run pnpm add."])
  await userEvent.keyboard("{End}")
  await expect.poll(() => document.activeElement).toBe(tabs()[2])
  // The focus is seen.
  expect(style(tabs()[2]!).outlineStyle + style(tabs()[2]!).boxShadow).not.toBe(
    "nonenone"
  )
  // The next stop is past the other tabs.
  await userEvent.tab()
  await userEvent.tab()
  expect(tabs()).not.toContain(document.activeElement)
})

it("keeps each group of a page on its own tab", async () => {
  await mount(
    <Written
      lines={[
        ...MANAGERS(),
        "",
        "<!-- ::start:tabs -->",
        "",
        "## React",
        "",
        "A component.",
        "",
        "## Vue",
        "",
        "A single file.",
        "",
        "<!-- ::end:tabs -->",
      ]}
    />
  )
  expect(shown(panels())).toEqual(["Run npm install.", "A component."])
  await userEvent.click(tabs()[2]!)
  await expect
    .poll(() => shown(panels()))
    .toEqual(["Run bun add.", "A component."])
  await userEvent.click(tabs()[4]!)
  await expect
    .poll(() => shown(panels()))
    .toEqual(["Run bun add.", "A single file."])
  expect(named()).toBe("vue")
})

it("draws one picker in place of the row, for a choice made once", async () => {
  await browser.viewport(1280, 800)
  await mount(<Written lines={MANAGERS(' kind="select"')} />)
  expect(tabs()).toHaveLength(0)
  const picker = document.querySelector<HTMLElement>(
    '[data-slot="select-trigger"]'
  )!
  expect(picker.getAttribute("aria-label")).toBe("Choose one")
  expect(picker.textContent).toBe("npm")
  // The picker has the text's width.
  expect(box(picker).width).toBe(696)
  const sections = () =>
    all("article > div > div").filter((part) => part.querySelector("p"))
  expect(sections()).toHaveLength(3)
  expect(shown(sections())).toEqual(["Run npm install."])
  // Nothing claims to be a tab's panel where there is no tab.
  expect(panels()).toHaveLength(0)

  await userEvent.click(picker)
  const choices = () => all('[role="option"]')
  await expect
    .poll(() => choices().map((choice) => choice.textContent))
    .toEqual(["npm", "pnpm", "Bun"])
  await userEvent.click(choices()[2]!)
  await expect.poll(() => shown(sections())).toEqual(["Run bun add."])
  expect(picker.textContent).toBe("Bun")
  expect(named()).toBe("bun")
})

it("lets more tabs than a phone is wide be swiped, and never the page", async () => {
  await browser.viewport(390, 800)
  await mount(
    <Written
      lines={[
        "<!-- ::start:tabs -->",
        ...[
          "npm",
          "pnpm",
          "Yarn",
          "Bun",
          "Vite+",
          "Deno",
          "JSR",
          "A longer name",
        ].flatMap((name) => ["", `## ${name}`, "", `Install with ${name}.`]),
        "",
        "<!-- ::end:tabs -->",
      ]}
    />
  )
  expect(document.documentElement.scrollWidth).toBe(390)
  const list = document.querySelector<HTMLElement>('[role="tablist"]')!
  expect(list.scrollWidth).toBeGreaterThan(list.clientWidth)
  expect(style(list).overflowX).toBe("auto")
  // No name is squeezed onto two lines to fit.
  for (const tab of tabs()) expect(box(tab).height).toBe(box(tabs()[0]!).height)
  // The last is reached by the keyboard, and scrolled into view.
  tabs()[0]!.focus()
  await userEvent.keyboard("{End}")
  await expect.poll(() => document.activeElement).toBe(tabs().at(-1))
  await expect
    .poll(() => box(tabs().at(-1)!).right)
    .toBeLessThanOrEqual(box(list).right + 1)
})

it("is readable by day and by night", async () => {
  await mount(<Written lines={MANAGERS()} />)
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const element of [...tabs(), panels()[0]!.querySelector("p")!])
      await expect
        .poll(() => contrast(element), {
          message: `${scheme}: ${element.textContent}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
})
