import type { ReactNode } from "react"
import { renderToString } from "react-dom/server"
import { extensions } from "@kirana-docs/core/markdown"
import { ComponentDocsProvider } from "@kirana-docs/react/components"
import type { ComponentDocsConfig } from "@kirana-docs/react/components"
import { DocsDocument } from "@kirana-docs/react/document"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { afterEach, beforeEach, expect, it } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import { Preview, previewDirectives } from "@/components/docs/preview"
import { proseComponents, proseDirectives } from "@/components/docs/prose"
import { Docs, contrast, mount, styled } from "./page.tsx"

/** A page of the site that shows one item alone: here a page of a line, by its address. */
const previewSrc = (item: string, combination?: string) =>
  `data:text/html,<body style="margin:0;font:16px sans-serif">${item} in ${combination ?? "the docs' own"}</body>`

const SITE: ComponentDocsConfig = {
  combinations: [
    {
      id: "react/base",
      label: "React · Base UI",
      framework: { id: "react", label: "React" },
      base: "Base UI",
    },
    {
      id: "react/aria",
      label: "React · React Aria",
      framework: { id: "react", label: "React" },
      base: "React Aria",
    },
    {
      id: "vue/reka",
      label: "Vue · Reka UI",
      framework: { id: "vue", label: "Vue" },
      base: "Reka UI",
    },
  ],
  previewSrc,
}

function Site({
  children,
  value,
}: {
  children: ReactNode
  value?: Partial<ComponentDocsConfig>
}) {
  return (
    <Docs>
      <ComponentDocsProvider value={{ ...SITE, ...value }}>
        <article style={{ maxWidth: 736, padding: 20 }}>{children}</article>
      </ComponentDocsProvider>
    </Docs>
  )
}

/** A page's Markdown, parsed as the engine parses it and drawn as a docs page draws it. */
function Written({
  lines,
  value,
}: {
  lines: string[]
  value?: Partial<ComponentDocsConfig>
}) {
  return (
    <Site {...(value ? { value } : {})}>
      <DocsDocument
        document={parseMarkdown(lines.join("\n"), { extensions })}
        components={proseComponents}
        directives={{ ...proseDirectives, ...previewDirectives }}
      />
    </Site>
  )
}

const all = <E extends Element = HTMLElement>(selector: string) => [
  ...document.querySelectorAll<E>(selector),
]
const style = (element: Element) => getComputedStyle(element)
const box = (element: Element) => element.getBoundingClientRect()
const frames = () => all<HTMLIFrameElement>("iframe")
const pickers = () => all('[data-slot="select-trigger"]')
const framed = () =>
  frames().map((frame) => decodeURI(frame.src).split(">")[1]!.split("<")[0])

/** Every frame's page that finished loading, in order. */
let loads: string[] = []
/**
 * While true, a frame's page is kept "on the way": its load is stopped before the frame hears of
 * it. How soon a page loads is the browser's and the machine's, so a test of the wait holds it.
 */
let held = false
const onLoad = (event: Event) => {
  if (!(event.target instanceof HTMLIFrameElement)) return
  if (held) event.stopPropagation()
  else loads.push(event.target.src)
}
beforeEach(() => {
  loads = []
  held = false
  document.addEventListener("load", onLoad, true)
})
afterEach(() => {
  document.removeEventListener("load", onLoad, true)
  localStorage.clear()
  document.cookie = "docs-ui-combination=; path=/; max-age=0"
})

it("draws an item's own page in a frame, at the height the embed names, loaded once", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Written
      lines={[
        "Before.",
        "",
        '<!-- ::preview item="button-demo" height="240" -->',
        "",
        '<!-- ::preview item="card" -->',
        "",
        '<!-- ::preview item="input" height="tall" -->',
      ]}
    />
  )
  expect(framed()).toEqual([
    "button-demo in the docs' own",
    "card in the docs' own",
    "input in the docs' own",
  ])
  const [frame] = frames()
  // Named for a screen reader, which would read its address otherwise.
  expect(frame!.title).toBe("Preview of button-demo")
  expect(frame!.getAttribute("loading")).toBe("lazy")
  // The height the embed names; 360 px where it names none, or no number.
  expect(frames().map((each) => box(each).height)).toEqual([240, 360, 360])
  // A frame on the page's ground, as wide as the text, with none of a figure's own margins.
  const figure = frame!.closest("figure")!
  const framing = frame!.parentElement!.parentElement!
  expect(style(figure).marginLeft).toBe("0px")
  expect(box(framing).width).toBe(696)
  expect(box(framing).height).toBe(242)
  expect(style(framing).borderTopWidth).toBe("1px")
  expect(style(framing).borderTopStyle).toBe("solid")
  expect(style(framing).backgroundColor).toBe(
    style(document.documentElement).backgroundColor
  )
  // An embed that names no combination has no picker.
  expect(pickers()).toHaveLength(0)

  // Said while its page is on the way, and no longer once it is there.
  await expect.poll(() => loads).toHaveLength(3)
  await expect.poll(() => document.querySelector('[role="status"]')).toBeNull()
  expect(frame!.parentElement!.getAttribute("aria-busy")).toBe("false")
  // Each page was asked for once.
  expect(new Set(loads).size).toBe(3)
})

it("says an item's page is on the way until it is there", async () => {
  held = true
  await mount(<Written lines={['<!-- ::preview item="button-demo" -->']} />)
  const stage = frames()[0]!.parentElement!
  expect(stage.getAttribute("aria-busy")).toBe("true")
  const status = stage.querySelector('[role="status"]')!
  expect(status.textContent).toBe("Loading the preview")
  // In the frame's middle, behind it.
  expect(box(status).height).toBe(360)
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    await expect
      .poll(() => contrast(status), { message: scheme })
      .toBeGreaterThanOrEqual(4.5)
  }
  // Once the page is there, nothing says it is on the way.
  held = false
  frames()[0]!.dispatchEvent(new Event("load"))
  await expect.poll(() => stage.getAttribute("aria-busy")).toBe("false")
  expect(stage.querySelector('[role="status"]')).toBeNull()
})

it("lets a reader choose the framework and base, once for every preview", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Written
      lines={[
        '<!-- ::preview item="button-demo" combinations="react/base,react/aria,vue/reka" -->',
        "",
        '<!-- ::preview item="card" combinations="vue/reka, react/base" -->',
        "",
        '<!-- ::preview item="input" combinations="react/base,react/aria" -->',
        "",
        '<!-- ::preview item="only" combinations="react/aria" -->',
      ]}
    />
  )
  // Each in the site's first combination it has; one with a single combination has no picker.
  expect(framed()).toEqual([
    "button-demo in react/base",
    "card in react/base",
    "input in react/base",
    "only in react/aria",
  ])
  expect(pickers().map((picker) => picker.textContent)).toEqual([
    "React · Base UI",
    "React · Base UI",
    "React · Base UI",
  ])
  const [picker] = pickers()
  expect(picker!.getAttribute("aria-label")).toBe("Framework and base")
  // Over the frame's start, at its own width.
  const framing = frames()[0]!.parentElement!.parentElement!
  expect(box(picker!).left).toBe(box(framing).left)
  expect(box(picker!).bottom).toBeLessThan(box(framing).top)
  expect(box(picker!).width).toBeLessThan(300)
  await expect.poll(() => loads).toHaveLength(4)
  const first = frames()[0]

  await userEvent.click(picker!)
  await styled()
  // Each framework a group of its bases, named by the group.
  const groups = all('[role="group"]')
  expect(groups.map((group) => group.textContent)).toEqual([
    "ReactBase UIReact Aria",
    "VueReka UI",
  ])
  for (const group of groups)
    expect(
      document.getElementById(group.getAttribute("aria-labelledby")!)!
        .textContent
    ).toBe(group.textContent!.startsWith("React") ? "React" : "Vue")
  const options = all('[role="option"]')
  expect(options.map((option) => option.textContent)).toEqual([
    "Base UI",
    "React Aria",
    "Reka UI",
  ])
  expect(options[0]!.getAttribute("aria-selected")).toBe("true")

  await userEvent.click(options[2]!)
  // Every preview that has it follows; one that does not stays on its own.
  await expect
    .poll(framed)
    .toEqual([
      "button-demo in vue/reka",
      "card in vue/reka",
      "input in react/base",
      "only in react/aria",
    ])
  expect(pickers().map((each) => each.textContent)).toEqual([
    "Vue · Reka UI",
    "Vue · Reka UI",
    "React · Base UI",
  ])
  // A new frame for the new page, not the old one moved on: no step is added to the history.
  expect(frames()[0]).not.toBe(first)
  // Kept: in storage, and in a cookie a server reads.
  expect(localStorage.getItem("docs-ui:combination")).toBe("vue/reka")
  expect(document.cookie).toContain("docs-ui-combination=vue%2Freka")
  await expect.poll(() => loads).toHaveLength(6)

  // A page opened later starts from the choice.
  await mount(
    <Written
      lines={[
        '<!-- ::preview item="later" combinations="react/base,vue/reka" -->',
      ]}
    />
  )
  await expect.poll(() => framed().at(-1)).toBe("later in vue/reka")
})

it("names a combination by its label where the site gives it no framework or base", async () => {
  await mount(
    <Written
      lines={[
        '<!-- ::preview item="button-demo" combinations="svelte/bits,solid/ark" -->',
      ]}
      value={{
        combinations: [
          { id: "svelte/bits", label: "Svelte with Bits UI" },
          { id: "solid/ark", label: "Solid with Ark UI" },
        ],
      }}
    />
  )
  expect(pickers()[0]!.textContent).toBe("Svelte with Bits UI")
  await userEvent.click(pickers()[0]!)
  await styled()
  expect(all('[role="option"]').map((option) => option.textContent)).toEqual([
    "Svelte with Bits UI",
    "Solid with Ark UI",
  ])
  // Its group is named from the id, which is all the site said of its framework.
  expect(all('[role="group"]').map((group) => group.textContent)).toEqual([
    "svelteSvelte with Bits UI",
    "solidSolid with Ark UI",
  ])
  await userEvent.keyboard("{Escape}")
})

it("is chosen from the keyboard", async () => {
  await mount(
    <Written
      lines={[
        '<!-- ::preview item="button-demo" combinations="react/base,react/aria,vue/reka" -->',
      ]}
    />
  )
  await userEvent.tab()
  expect(document.activeElement).toBe(pickers()[0])
  // The focus is seen.
  expect(
    style(pickers()[0]!).outlineStyle + style(pickers()[0]!).boxShadow
  ).not.toBe("nonenone")
  await userEvent.keyboard("{Enter}")
  await expect.poll(() => all('[role="option"]')).toHaveLength(3)
  await userEvent.keyboard("{ArrowDown}{Enter}")
  await expect.poll(framed).toEqual(["button-demo in react/aria"])
  // The list is closed and the focus back on the picker.
  await expect.poll(() => all('[role="option"]')).toHaveLength(0)
  await expect.poll(() => document.activeElement).toBe(pickers()[0])
  // The frame is the next stop.
  await userEvent.tab()
  expect(document.activeElement).toBe(frames()[0])
})

it("shows a whole page as on a desktop, and gives a wide item the window's width", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Written
      lines={[
        '<!-- ::preview item="dashboard" block="true" -->',
        "",
        '<!-- ::preview item="menu" wide="true" height="300" -->',
        "",
        // A block is laid out as a block, whatever else the embed says.
        '<!-- ::preview item="both" block="true" wide="true" -->',
      ]}
    />
  )
  const [block, wide, both] = frames()
  const stage = (frame: Element) => frame.parentElement!
  // 1600 px of page in a box of 4 to 2.5, cut at the box's end.
  expect(box(block!).width).toBe(1600)
  expect(box(stage(block!)).width).toBe(694)
  expect(Math.round(box(stage(block!)).height)).toBe(434)
  expect(box(block!).height).toBe(box(stage(block!)).height)
  expect(box(block!).left).toBe(box(stage(block!)).left)
  expect(style(stage(block!)).overflow).toBe("hidden")
  expect(box(both!).width).toBe(1600)

  // As wide as the window, its middle in the box's middle, at the embed's height.
  expect(box(wide!).width).toBe(document.documentElement.clientWidth)
  expect(box(stage(wide!)).height).toBe(300)
  expect(box(wide!).height).toBe(300)
  const middle = (element: Element) =>
    box(element).left + box(element).width / 2
  expect(Math.round(middle(wide!))).toBe(Math.round(middle(stage(wide!))))
  expect(style(stage(wide!)).overflow).toBe("hidden")
  // Neither widens the page.
  expect(document.documentElement.scrollWidth).toBe(1280)
})

it("sets a line under the frame, and says so where there is no preview", async () => {
  await mount(
    <Written
      lines={[
        '<!-- ::preview item="chart" caption="A chart of one series." -->',
        "",
        "<!-- ::preview -->",
      ]}
    />
  )
  const caption = document.querySelector("figcaption")!
  expect(caption.textContent).toBe("A chart of one series.")
  expect(box(caption).top).toBeGreaterThan(box(frames()[0]!).bottom)
  expect(style(caption).textAlign).toBe("center")
  // An embed that names no item says what is wrong with it.
  const missing = () => all("article > p").map((each) => each.textContent)
  expect(missing()).toEqual(["No preview: the embed names no item."])
  expect(frames()).toHaveLength(1)

  // A site that serves no previews says so for each, and frames nothing.
  await mount(
    <Written
      lines={[
        '<!-- ::preview item="chart" combinations="react/base,vue/reka" -->',
      ]}
      value={{ previewSrc: undefined }}
    />
  )
  expect(missing().at(-1)).toBe("No preview for chart.")
  const last = all("article").at(-1)!
  expect(last.querySelector("iframe")).toBeNull()
  expect(last.querySelector('[data-slot="select-trigger"]')).toBeNull()
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    await expect
      .poll(() => contrast(last.querySelector("p")!), {
        message: scheme,
      })
      .toBeGreaterThanOrEqual(4.5)
  }
})

it("has no frame on a page made ahead, and the frame's room is kept for it", () => {
  const made = renderToString(
    <Site>
      <Preview
        item="button-demo"
        height="240"
        combinations="react/base,vue/reka"
      />
    </Site>
  )
  // The frame would load twice: the page made ahead knows neither the reader's choice nor what
  // the browser has saved.
  expect(made).not.toContain("<iframe")
  expect(made).toContain("height:240px")
  // Nothing moves when the frame comes, and nothing is said to be loading before it is asked for.
  expect(made).toContain('aria-busy="false"')
  expect(made).not.toContain('role="status"')
  // The picker is there, on the site's first combination.
  expect(made).toContain("React · Base UI")
})

it("says its words in a site's own language", async () => {
  held = true
  await mount(
    <Site>
      <Preview
        item="tombol"
        combinations="react/base,vue/reka"
        words={{
          picker: "Kerangka dan dasar",
          loading: "Memuat pratinjau",
          frame: (item) => `Pratinjau ${item}`,
        }}
      />
      <Preview words={{ missing: () => "Tidak ada pratinjau." }} />
    </Site>
  )
  expect(pickers()[0]!.getAttribute("aria-label")).toBe("Kerangka dan dasar")
  expect(frames()[0]!.title).toBe("Pratinjau tombol")
  expect(document.querySelector('[role="status"]')!.textContent).toBe(
    "Memuat pratinjau"
  )
  expect(all("article > p").at(-1)!.textContent).toBe("Tidak ada pratinjau.")
})

it("fits a phone, and is readable by day and by night", async () => {
  await browser.viewport(390, 800)
  await mount(
    <Written
      lines={[
        '<!-- ::preview item="button-demo" combinations="react/base,react/aria,vue/reka" caption="A button, in each of its sizes and with a long line under it to wrap." -->',
        "",
        '<!-- ::preview item="dashboard" block="true" -->',
        "",
        '<!-- ::preview item="menu" wide="true" -->',
      ]}
    />
  )
  expect(document.documentElement.scrollWidth).toBe(390)
  const [frame] = frames()
  expect(box(frame!).width).toBe(348)
  expect(box(pickers()[0]!).right).toBeLessThanOrEqual(370)
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const element of [
      pickers()[0]!,
      document.querySelector("figcaption")!,
    ])
      await expect
        .poll(() => contrast(element), {
          message: `${scheme}: ${element.textContent}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
})
