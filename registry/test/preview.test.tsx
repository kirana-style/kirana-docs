import type { ReactNode } from "react"
import { renderToString } from "react-dom/server"
import { highlightCss } from "@kirana-docs/core/highlight-css"
import { extensions } from "@kirana-docs/core/markdown"
import { ComponentDocsProvider } from "@kirana-docs/react/components"
import type { ComponentDocsConfig } from "@kirana-docs/react/components"
import { DocsDocument } from "@kirana-docs/react/document"
import { parseMarkdown } from "@tanstack/markdown/parser"
import {
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
} from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import { Preview, previewDirectives } from "@/components/docs/preview"
import { proseComponents, proseDirectives } from "@/components/docs/prose"
import { Docs, contrast, mount, styled, touchSize } from "./page.tsx"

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

it("asks it of an address that asks for nothing yet", async () => {
  await mount(
    <Site value={{ previewSrc: (item) => `/preview/${item}.html` }}>
      <Preview item="button-demo" query="lang=ar" framedQuery="width=1280" />
    </Site>
  )
  await expect
    .poll(() => frames()[0]?.getAttribute("src"))
    .toBe("/preview/button-demo.html?lang=ar&width=1280")
})

it("asks more of the item's page, and holds a site's own choices round it", async () => {
  await browser.viewport(1280, 800)
  serving({ "/r/demos/button-demo.json": BUTTON })
  const frameRef = { current: null as HTMLIFrameElement | null }
  const drawn = (query: string, combinations = "react/base,vue/reka") => (
    <Site
      value={{
        demoCode,
        previewSrc: (item, combination) =>
          `/preview/${item}.html${combination ? `?on=${combination}` : ""}`,
      }}
    >
      <Preview
        item="button-demo"
        combinations={combinations}
        query={query}
        framedQuery="width=1280"
        frameRef={frameRef}
        beside={<button type="button">Large</button>}
        bar={<p data-bar="">Read from right to left</p>}
        codeNote={<span data-note="">Kept in English.</span>}
      />
    </Site>
  )
  const { render } = await mount(drawn("size=lg"))
  await expect.poll(() => shows()[0]?.disabled).toBe(false)
  const [frame] = frames()
  const asked = () => frames()[0]!.getAttribute("src")
  const alone = () =>
    named("Open the preview alone, in a new tab")!.getAttribute("href")
  expect(frameRef.current).toBe(frame)
  // The frame alone is told what only a frame needs.
  expect(asked()).toBe(
    "/preview/button-demo.html?on=react/base&size=lg&width=1280"
  )
  expect(alone()).toBe("/preview/button-demo.html?on=react/base&size=lg")

  // The site's choice shares the picker's row, at its far end; its bar is over the item, in the
  // same box.
  const beside = all("figure button").find(
    (button) => button.textContent === "Large"
  )!
  const middle = (element: Element) =>
    box(element).top + box(element).height / 2
  expect(Math.abs(middle(beside) - middle(pickers()[0]!))).toBeLessThan(1)
  expect(box(beside).right).toBe(box(document.querySelector("figure")!).right)
  const bar = document.querySelector("[data-bar]")!.parentElement!
  expect(style(bar).borderBottomWidth).toBe("1px")
  expect(box(bar).bottom).toBe(box(frame!).top)
  expect(box(bar).left).toBe(box(frame!).left)

  // The note is said with the code, clear of the actions in its corner.
  expect(document.querySelector("[data-note]")).toBeNull()
  await userEvent.click(shows()[0]!)
  await expect.poll(() => named("Copy code")).not.toBeNull()
  const note = document.querySelector("[data-note]")!
  expect(box(note).bottom).toBeLessThanOrEqual(
    box(document.querySelector("figure pre")!).top
  )
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    await expect.poll(() => contrast(note)).toBeGreaterThanOrEqual(4.5)
  }

  // Asked for something else, it is a new page; a site's choice stands where there is no picker.
  render(drawn("", "react/base"))
  await expect
    .poll(asked)
    .toBe("/preview/button-demo.html?on=react/base&width=1280")
  expect(pickers()).toHaveLength(0)
  expect(frameRef.current).toBe(frames()[0])
  expect(box(beside).right).toBe(box(document.querySelector("figure")!).right)
})

it("cuts a whole page read from right to left at its left", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Written
      lines={[
        '<!-- ::preview item="sidebar" block="true" -->',
        "",
        '<!-- ::preview item="sidebar" block="true" direction="rtl" -->',
      ]}
    />
  )
  const [english, arabic] = frames()
  const room = (frame: Element) => box(frame.parentElement!)
  expect(box(english!).width).toBe(1600)
  expect(box(english!).left).toBe(room(english!).left)
  expect(box(arabic!).width).toBe(1600)
  expect(box(arabic!).right).toBe(room(arabic!).right)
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

// The engine's stylesheet, which a site's content step writes to a file it loads: a demo's code
// is coloured by it, as a page's own is.
beforeAll(() => {
  const sheet = document.createElement("style")
  sheet.textContent = highlightCss()
  document.head.append(sheet)
})

const demoCode = (item: string) => `/r/demos/${item}.json`

/**
 * The site answering for its demos' code: each address has the document the test gives it, a
 * status, or a promise the test settles. Every other address is fetched for real: the page's
 * stylesheet fetches itself again, and an answer made up for it would replace every style.
 */
function serving(answers: Record<string, unknown>) {
  const real = window.fetch.bind(window)
  return vi.spyOn(window, "fetch").mockImplementation((input, init) => {
    if (typeof input !== "string" || !(input in answers))
      return real(input, init)
    const answer = answers[input]
    if (answer instanceof Promise) return answer as Promise<Response>
    if (typeof answer === "number")
      return Promise.resolve(new Response("Not found", { status: answer }))
    return Promise.resolve(new Response(JSON.stringify(answer)))
  })
}

const LONG = [
  'import { Button } from "@/components/ui/button"',
  "",
  "// A button, in each of its sizes.",
  "export function ButtonDemo() {",
  ...Array.from(
    { length: 24 },
    (_, index) => `  const size${index} = ${index}`
  ),
  "  return <Button>Save</Button>",
  "}",
]
const BUTTON = {
  "react/base": LONG.join("\n"),
  "react/aria": { same: "react/base" },
  "vue/reka": "<template>\n  <Button>Save</Button>\n</template>",
}

/** The code's panel under a frame, and what stands on it. */
const panels = () =>
  all("figure pre").map((pre) => pre.parentElement!.parentElement!)
const shows = () =>
  all<HTMLButtonElement>("figure button").filter(
    (button) => button.textContent === "View code"
  )
const named = (label: string) =>
  document.querySelector<HTMLElement>(`figure [aria-label="${label}"]`)

it("shows a demo's first lines under its frame, and all of it when asked", async () => {
  await browser.viewport(1280, 800)
  const written = vi
    .spyOn(navigator.clipboard, "writeText")
    .mockResolvedValue(undefined)
  serving({ "/r/demos/button-demo.json": BUTTON })
  await mount(
    <Written
      value={{ demoCode }}
      lines={[
        '<!-- ::preview item="button-demo" height="240" -->',
        "",
        "After.",
      ]}
    />
  )
  await expect.poll(() => shows()[0]?.disabled).toBe(false)
  const [panel] = panels()
  const pre = panel!.querySelector("pre")!
  // Three lines of it, in the room the panel had before they came.
  expect(pre.textContent).toBe(LONG.slice(0, 3).join("\n"))
  expect(Math.round(box(panel!).height)).toBe(91)
  expect(panel!.getAttribute("aria-busy")).toBe("false")
  // Under the frame, in the frame's own box and on its ground, a line between them.
  const framing = frames()[0]!.parentElement!.parentElement!
  expect(panel!.parentElement).toBe(framing)
  expect(box(panel!).top).toBe(box(frames()[0]!).bottom)
  expect(style(panel!).borderTopWidth).toBe("1px")
  expect(style(panel!).borderTopStyle).toBe("solid")
  // Coloured as a page's own code is, once the highlighter is there.
  await expect
    .poll(() => pre.querySelector(".th-keyword")?.textContent)
    .toBe("import")
  expect(pre.getAttribute("data-slot")).toBe("code-block-source")
  expect(pre.hasAttribute("data-line-numbers")).toBe(false)

  const show = shows()[0]!
  expect(show.getAttribute("aria-expanded")).toBe("false")
  // The button is in the panel's middle, over the lines.
  expect(
    Math.abs(
      box(show).left +
        box(show).width / 2 -
        (box(panel!).left + box(panel!).width / 2)
    )
  ).toBeLessThan(2)
  expect(
    Math.abs(
      box(show).top +
        box(show).height / 2 -
        (box(panel!).top + box(panel!).height / 2)
    )
  ).toBeLessThan(2)
  expect(named("Hide code")).toBeNull()
  expect(named("Copy code")).toBeNull()

  await userEvent.click(show)
  await expect.poll(() => pre.textContent).toBe(LONG.join("\n"))
  expect(shows()).toHaveLength(0)
  // All of it scrolls in a room of its own: the page gets no longer than that.
  const room = pre.parentElement!
  expect(box(room).height).toBe(288)
  expect(room.scrollHeight).toBeGreaterThan(600)
  expect(style(room).overflowY).toBe("auto")
  // The focus is on the button that folds it again: the one pressed is gone.
  const hide = named("Hide code")!
  expect(document.activeElement).toBe(hide)
  expect(hide.getAttribute("aria-expanded")).toBe("true")
  expect(hide.querySelector("svg")!.childElementCount).toBeGreaterThan(0)

  await userEvent.click(named("Copy code")!)
  await expect.poll(() => written.mock.calls.at(-1)?.[0]).toBe(LONG.join("\n"))

  await userEvent.click(hide)
  await expect.poll(() => pre.textContent).toBe(LONG.slice(0, 3).join("\n"))
  expect(Math.round(box(panel!).height)).toBe(91)
  expect(document.activeElement).toBe(shows()[0])
})

it("keeps the code's room while it is on the way, and says so", async () => {
  let answer!: (response: Response) => void
  serving({
    "/r/demos/slow.json": new Promise<Response>((resolve) => {
      answer = resolve
    }),
  })
  await mount(
    <Written
      value={{ demoCode }}
      lines={['<!-- ::preview item="slow" -->', "", "After."]}
    />
  )
  const [panel] = panels()
  expect(panel!.getAttribute("aria-busy")).toBe("true")
  expect(shows()[0]!.disabled).toBe(true)
  expect(Math.round(box(panel!).height)).toBe(91)
  const after = all("article p").at(-1)!
  const top = box(after).top
  // The page's first paint did not take the focus for it.
  expect(document.activeElement).toBe(document.body)

  answer(new Response(JSON.stringify({ "react/base": "const a = 1" })))
  await expect.poll(() => shows()[0]!.disabled).toBe(false)
  expect(panel!.getAttribute("aria-busy")).toBe("false")
  expect(panel!.querySelector("pre")!.textContent).toBe("const a = 1")
  // Nothing under it moved.
  expect(box(after).top).toBe(top)
})

it("has the code's room on a page made ahead, with nothing to open yet", () => {
  const made = renderToString(
    <Site value={{ demoCode }}>
      <Preview item="button-demo" />
    </Site>
  )
  // The button is there and waits for the code; the link waits for the frame's address.
  expect(made).toContain("View code")
  expect(made).toContain("disabled")
  expect(made).toContain('aria-busy="true"')
  expect(made).not.toContain("Open the preview alone")
})

it("has no code where there is none to show", async () => {
  const fetched = serving({
    "/r/demos/gone.json": 404,
    "/r/demos/other.json": { "vue/reka": "<template />" },
    "/r/demos/hidden.json": BUTTON,
    "/r/demos/dashboard.json": BUTTON,
  })
  const asked = (item: string) =>
    fetched.mock.calls.some(([input]) => input === demoCode(item))
  await mount(
    <Written
      value={{ demoCode }}
      lines={[
        '<!-- ::preview item="gone" -->',
        "",
        '<!-- ::preview item="other" -->',
        "",
        '<!-- ::preview item="hidden" code="false" -->',
        "",
        '<!-- ::preview item="dashboard" block="true" -->',
      ]}
    />
  )
  // A site that did not answer, and a demo with no code in the combination shown: no panel.
  await expect.poll(panels).toHaveLength(0)
  expect(asked("gone")).toBe(true)
  expect(asked("other")).toBe(true)
  // An embed that asks for none, and a whole page, ask the site for nothing.
  expect(asked("hidden")).toBe(false)
  expect(asked("dashboard")).toBe(false)
  expect(frames()).toHaveLength(4)
  // Each frame's box is the frame alone again.
  const framing = frames()[0]!.parentElement!.parentElement!
  expect(box(framing).height).toBe(362)
})

it("shows the code of the combination the frame shows", async () => {
  await browser.viewport(1280, 800)
  const fetched = serving({ "/r/demos/button-demo.json": BUTTON })
  await mount(
    <Written
      value={{ demoCode }}
      lines={[
        '<!-- ::preview item="button-demo" combinations="react/base,react/aria,vue/reka" -->',
      ]}
    />
  )
  await expect.poll(() => shows()[0]?.disabled).toBe(false)
  const text = () => document.querySelector("figure pre")!.textContent
  expect(text()).toBe(LONG.slice(0, 3).join("\n"))
  expect(document.querySelector("figure pre")!.getAttribute("data-lang")).toBe(
    "tsx"
  )

  await userEvent.click(pickers()[0]!)
  await styled()
  await userEvent.click(all('[role="option"]')[2]!)
  await expect.poll(framed).toEqual(["button-demo in vue/reka"])
  await expect
    .poll(text)
    .toBe("<template>\n  <Button>Save</Button>\n</template>")
  expect(document.querySelector("figure pre")!.getAttribute("data-lang")).toBe(
    "vue"
  )
  // The document holds every combination's code: it is asked for once.
  expect(
    fetched.mock.calls.filter(([input]) => input === demoCode("button-demo"))
  ).toHaveLength(1)
})

it("opens the framed page alone, from the code's corner", async () => {
  await browser.viewport(1280, 800)
  serving({ "/r/demos/button-demo.json": BUTTON })
  await mount(
    <Written
      value={{ demoCode }}
      lines={['<!-- ::preview item="button-demo" -->']}
    />
  )
  await expect.poll(() => shows()[0]?.disabled).toBe(false)
  const alone = named(
    "Open the preview alone, in a new tab"
  ) as HTMLAnchorElement
  expect(alone.href).toBe(frames()[0]!.src)
  expect(alone.target).toBe("_blank")
  expect(alone.rel).toBe("noreferrer")
  expect(alone.title).toBe("Open the preview alone, in a new tab")
  expect(alone.querySelector("svg")!.childElementCount).toBeGreaterThan(0)
  // In the panel's far corner, and over the fade: the pointer reaches it.
  const [panel] = panels()
  expect(box(panel!).right - box(alone).right).toBeLessThan(12)
  const middle = box(alone)
  expect(
    alone.contains(
      document.elementFromPoint(
        middle.left + middle.width / 2,
        middle.top + middle.height / 2
      )
    )
  ).toBe(true)
  expect(touchSize(alone)).toEqual({ width: ["2.75rem"], height: ["2.75rem"] })

  // The keyboard reaches the code's button, then the link; Enter opens the code.
  shows()[0]!.focus()
  await userEvent.tab()
  expect(document.activeElement).toBe(alone)
  await userEvent.tab({ shift: true })
  await userEvent.keyboard("{Enter}")
  await expect.poll(() => document.activeElement).toBe(named("Hide code"))
  // Then the link, the fold and the copy, in the order they stand.
  await userEvent.tab({ shift: true })
  expect(document.activeElement).toBe(alone)
  await userEvent.tab()
  await userEvent.tab()
  expect(document.activeElement).toBe(named("Copy code"))
})

it("says the code's words in a site's own language", async () => {
  serving({ "/r/demos/tombol.json": { "react/base": "const a = 1" } })
  await mount(
    <Site value={{ demoCode }}>
      <Preview
        item="tombol"
        words={{
          code: "Lihat kode",
          hide: "Sembunyikan kode",
          alone: "Buka pratinjau",
          copy: "Salin kode",
        }}
      />
    </Site>
  )
  const show = () =>
    all<HTMLButtonElement>("figure button").find(
      (button) => button.textContent === "Lihat kode"
    )
  await expect.poll(() => show()?.disabled).toBe(false)
  expect(named("Buka pratinjau")).not.toBeNull()
  await userEvent.click(show()!)
  await expect.poll(() => named("Sembunyikan kode")).not.toBeNull()
  expect(named("Salin kode")).not.toBeNull()
})

it("keeps a demo's code inside a phone, readable by day and by night", async () => {
  await browser.viewport(390, 800)
  serving({
    "/r/demos/wide.json": {
      "react/base": [
        'import { defineTokens } from "@kirana-style/core" // a line far longer than a phone is wide, to scroll',
        "// One name for each decision.",
        'export const theme = defineTokens("theme", { primary: "blue" })',
        "const a = 1",
      ].join("\n"),
    },
  })
  await mount(
    <Written value={{ demoCode }} lines={['<!-- ::preview item="wide" -->']} />
  )
  await expect.poll(() => shows()[0]?.disabled).toBe(false)
  await expect
    .poll(() => document.querySelector("figure pre .th-comment"))
    .not.toBeNull()
  expect(document.documentElement.scrollWidth).toBe(390)
  await userEvent.click(shows()[0]!)
  await expect.poll(() => named("Hide code")).not.toBeNull()
  expect(document.documentElement.scrollWidth).toBe(390)
  const [panel] = panels()
  const room = panel!.querySelector("pre")!.parentElement!
  expect(room.scrollWidth).toBeGreaterThan(room.clientWidth)
  expect(box(named("Copy code")!).right).toBeLessThanOrEqual(370)
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    for (const element of [
      panel!.querySelector("pre")!,
      ...panel!.querySelectorAll("pre .th-token"),
      named("Hide code")!,
      named("Copy code")!,
      named("Open the preview alone, in a new tab")!,
    ])
      await expect
        .poll(() => contrast(element), {
          message: `${scheme}: ${element.className} ${element.textContent!.slice(0, 30)}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
  // The button that shows the code, on its own ground.
  await userEvent.click(named("Hide code")!)
  await expect.poll(() => shows()).toHaveLength(1)
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    await expect
      .poll(() => contrast(shows()[0]!), { message: scheme })
      .toBeGreaterThanOrEqual(4.5)
  }
})
