import { highlightCss } from "@kirana-docs/core/highlight-css"
import { extensions } from "@kirana-docs/core/markdown"
import { DocsDocument } from "@kirana-docs/react/document"
import { css } from "@kirana-style/core"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { afterEach, beforeAll, expect, it, vi } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import {
  InstallTabs,
  PackageManagerTabs,
  installDirectives,
} from "@/components/docs/install-tabs"
import { proseComponents, proseDirectives } from "@/components/docs/prose"
import { TabsContent } from "@/components/ui/tabs"
import { Docs, contrast, mount } from "./page.tsx"

// The engine's stylesheet, which a site's content step writes to a file it loads.
beforeAll(() => {
  const sheet = document.createElement("style")
  sheet.textContent = highlightCss()
  document.head.append(sheet)
})

const KEY = "docs-ui:package-manager"
afterEach(() => localStorage.removeItem(KEY))

/** A page's Markdown, parsed as the engine parses it and drawn as a docs page draws it. */
function Written({ lines }: { lines: string[] }) {
  return (
    <Docs>
      <article style={{ maxWidth: 736, padding: 20 }}>
        <DocsDocument
          document={parseMarkdown(lines.join("\n"), { extensions })}
          components={proseComponents}
          directives={{ ...proseDirectives, ...installDirectives }}
        />
      </article>
    </Docs>
  )
}

const all = (selector: string) => [
  ...document.querySelectorAll<HTMLElement>(selector),
]
const style = (element: Element) => getComputedStyle(element)
const box = (element: Element) => element.getBoundingClientRect()
const tabs = (within: ParentNode = document) => [
  ...within.querySelectorAll<HTMLElement>('[role="tab"]'),
]
const commands = () => all("pre").map((pre) => pre.textContent)
const chosen = (within: ParentNode = document) =>
  tabs(within).find((tab) => tab.getAttribute("aria-selected") === "true")
    ?.textContent

it("writes the install command for each manager, in a terminal's window under their row", async () => {
  const written = vi
    .spyOn(navigator.clipboard, "writeText")
    .mockResolvedValue(undefined)
  await mount(
    <Written
      lines={[
        '<!-- ::install packages="@kirana-style/core" dev="@kirana-style/vite" -->',
      ]}
    />
  )
  // Each tab says what its manager calls itself, not the command it is typed as.
  expect(tabs().map((tab) => tab.textContent)).toEqual([
    "npm",
    "pnpm",
    "Yarn",
    "Bun",
    "Vite+",
    "Deno",
  ])
  expect(
    document.querySelector('[role="tablist"]')!.getAttribute("aria-label")
  ).toBe("Package manager")
  expect(chosen()).toBe("npm")
  expect(commands()).toEqual([
    "$ npm install @kirana-style/core\n$ npm install -D @kirana-style/vite",
  ])
  // The command stands in a terminal's window, named by the chosen manager's tab.
  const window = document.querySelector('figure[data-variant="terminal"]')!
  const panel = window.closest('[role="tabpanel"]')!
  expect(panel.getAttribute("aria-labelledby")).toBe(tabs()[0]!.id)
  // The prompt is the engine's, coloured by its stylesheet and left out of a selection.
  const prompt = window.querySelector(".th-prompt")!
  expect(prompt.textContent).toBe("$")
  expect(style(prompt).userSelect).toBe("none")
  expect(style(prompt).color).not.toBe(style(prompt.parentElement!).color)

  await userEvent.click(tabs()[3]!)
  await expect
    .poll(commands)
    .toEqual(["$ bun add @kirana-style/core\n$ bun add -d @kirana-style/vite"])
  expect(chosen()).toBe("Bun")
  expect(
    document.querySelector('[role="tabpanel"]')!.getAttribute("aria-labelledby")
  ).toBe(tabs()[3]!.id)

  // Copying takes the commands, without their prompts.
  await userEvent.click(
    document.querySelector<HTMLElement>('[aria-label="Copy code"]')!
  )
  await expect
    .poll(() => written.mock.calls.at(-1)?.[0])
    .toBe("bun add @kirana-style/core\nbun add -d @kirana-style/vite")
})

it("shows how each manager runs, executes, creates and scripts", async () => {
  await mount(
    <Written
      lines={[
        '<!-- ::install run="kirana-style@latest init; kirana-style@latest ui init" -->',
        "",
        '<!-- ::install exec="kirana-style check" -->',
        "",
        '<!-- ::install create="vite-plus my-app --template react" -->',
        "",
        '<!-- ::install script="lint build" -->',
      ]}
    />
  )
  expect(commands()).toEqual([
    "$ npx kirana-style@latest init\n$ npx kirana-style@latest ui init",
    "$ npx kirana-style check",
    "$ npm create vite-plus@latest -- my-app --template react",
    "$ npm run lint\n$ npm run build",
  ])
  // One choice for every block on the page.
  const rows = all('[role="tablist"]')
  await userEvent.click(tabs(rows[2]!)[5]!)
  await expect
    .poll(commands)
    .toEqual([
      "$ deno run -A npm:kirana-style@latest init\n$ deno run -A npm:kirana-style@latest ui init",
      "$ deno run -A npm:kirana-style check",
      "$ deno run -A npm:create-vite-plus my-app --template react",
      "$ deno task lint\n$ deno task build",
    ])
  for (const row of rows) expect(chosen(row)).toBe("Deno")
})

it("opens on the manager the reader chose before", async () => {
  localStorage.setItem(KEY, "pnpm")
  await mount(<Written lines={['<!-- ::install packages="react" -->']} />)
  await expect.poll(commands).toEqual(["$ pnpm add react"])
  expect(chosen()).toBe("pnpm")
})

it("is worked from the keyboard: one stop for the row, the arrows between managers", async () => {
  await mount(<Written lines={['<!-- ::install packages="react" -->']} />)
  await userEvent.tab()
  expect(document.activeElement).toBe(tabs()[0])
  await userEvent.keyboard("{ArrowRight}")
  await expect.poll(() => document.activeElement).toBe(tabs()[1])
  await userEvent.keyboard("{Enter}")
  await expect.poll(commands).toEqual(["$ pnpm add react"])
  await userEvent.keyboard("{End}")
  await expect.poll(() => document.activeElement).toBe(tabs()[5])
  // The focus is seen.
  expect(style(tabs()[5]!).outlineStyle + style(tabs()[5]!).boxShadow).not.toBe(
    "nonenone"
  )
  // The next stops are past the other managers: the command's panel, then its copy button.
  await userEvent.tab()
  expect(tabs()).not.toContain(document.activeElement)
  if (document.activeElement!.getAttribute("role") === "tabpanel")
    await userEvent.tab()
  expect(document.activeElement!.getAttribute("aria-label")).toBe("Copy code")
})

it("offers fewer managers to a project that runs with one, under a name of its own", async () => {
  localStorage.setItem(KEY, "pnpm")
  await mount(
    <Docs>
      <InstallTabs
        packages="react"
        managers={["vp", "bun"]}
        names={{ bun: "Bun 1.5" }}
        label="Pengelola paket"
      />
      <InstallTabs packages="react" />
    </Docs>
  )
  const [few, every] = all('[role="tablist"]')
  expect(few!.getAttribute("aria-label")).toBe("Pengelola paket")
  // A site's own name for one, and the manager's own for the other.
  expect(tabs(few!).map((tab) => tab.textContent)).toEqual(["Vite+", "Bun 1.5"])
  // The reader's manager is not offered there: the first that is, and theirs where it is.
  await expect.poll(commands).toEqual(["$ vp add react", "$ pnpm add react"])
  expect(chosen(few!)).toBe("Vite+")
  expect(chosen(every!)).toBe("pnpm")
})

it("gives the row alone to what else writes a command for the reader's manager", async () => {
  await mount(
    <Docs>
      <PackageManagerTabs>
        <TabsContent value="npm">For npm</TabsContent>
        <TabsContent value="yarn">For Yarn</TabsContent>
      </PackageManagerTabs>
    </Docs>
  )
  const panel = () => document.querySelector('[role="tabpanel"]')!.textContent
  expect(panel()).toBe("For npm")
  await userEvent.click(tabs()[2]!)
  await expect.poll(panel).toBe("For Yarn")
  expect(localStorage.getItem(KEY)).toBe("yarn")
})

it("keeps a phone's page from scrolling sideways, the row and the command each in its own box", async () => {
  await browser.viewport(320, 700)
  await mount(
    <Written
      lines={[
        '<!-- ::install packages="@kirana-style/core @kirana-style/vite @kirana-style/states @kirana-style/preset-scales" -->',
      ]}
    />
  )
  expect(document.documentElement.scrollWidth).toBe(320)
  // The managers' row, wider than its room, starts at its first tab.
  const row = document.querySelector('[role="tablist"]')!
  expect(row.scrollWidth).toBeGreaterThan(row.clientWidth)
  expect(
    row.querySelector('[role="tab"]')!.getBoundingClientRect().left
  ).toBeGreaterThanOrEqual(row.getBoundingClientRect().left)
  const list = document.querySelector<HTMLElement>('[role="tablist"]')!
  expect(style(list).overflowX).toBe("auto")
  expect(box(list).right).toBeLessThanOrEqual(300)
  // No name is squeezed onto two lines to fit.
  for (const tab of tabs()) expect(box(tab).height).toBe(box(tabs()[0]!).height)
  // The last manager is reached by the keyboard, and scrolled into view.
  tabs()[0]!.focus()
  await userEvent.keyboard("{End}")
  await expect.poll(() => document.activeElement).toBe(tabs().at(-1))
  await expect
    .poll(() => box(tabs().at(-1)!).right)
    .toBeLessThanOrEqual(box(list).right + 1)
  // A long command scrolls in the window.
  const scroller = document.querySelector("figcaption + div")!
  expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth)

  await browser.viewport(390, 800)
  await expect.poll(() => document.documentElement.scrollWidth).toBe(390)
})

it("sits one space above what follows, as a code block does", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Written
      lines={['<!-- ::install packages="react" -->', "", "After the block."]}
    />
  )
  const window = document.querySelector("figure")!
  const after = document.querySelector("article p")!
  expect(box(after).top - box(window).bottom).toBe(20)
  expect(box(window).width).toBe(696)
})

it("is readable by day and by night", async () => {
  await mount(<Written lines={['<!-- ::install packages="react" -->']} />)
  const window = document.querySelector("figure")!
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const element of [
      ...tabs(),
      window.querySelector("pre")!,
      window.querySelector(".th-prompt")!,
      window.querySelector("figcaption")!,
    ])
      await expect
        .poll(() => contrast(element), {
          message: `${scheme}: ${element.textContent}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
})

const looks = {
  list: css({ backgroundColor: "rgb(240, 240, 240)" }),
  tab: css({ letterSpacing: "1px" }),
  name: css({ color: "rgb(0, 0, 200)" }),
}

it("draws a site's logo before each manager's name, and its row as the site does", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Docs>
      <InstallTabs
        packages="react"
        mark={(manager) => <svg data-mark={manager} width="14" />}
        listSx={looks.list}
        tabSx={looks.tab}
        nameSx={looks.name}
      />
    </Docs>
  )
  const list = document.querySelector('[role="tablist"]')!
  expect(style(list).backgroundColor).toBe("rgb(240, 240, 240)")
  expect(list.querySelectorAll("[data-mark]")).toHaveLength(6)
  const [npm] = tabs()
  const [logo, name] = [...npm!.children]
  expect(logo!.getAttribute("data-mark")).toBe("npm")
  expect(name!.textContent).toBe("npm")
  expect(style(npm!).letterSpacing).toBe("1px")
  expect(style(name!).color).toBe("rgb(0, 0, 200)")
  expect(commands()).toEqual(["$ npm install react"])
})
