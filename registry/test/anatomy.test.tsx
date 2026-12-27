import { extensions } from "@kirana-docs/core/markdown"
import { DocsDocument } from "@kirana-docs/react/document"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { expect, it } from "vite-plus/test"
import { page as browser } from "vite-plus/test/browser"

import { Anatomy, anatomyDirectives } from "@/components/docs/anatomy"
import { proseComponents, proseDirectives } from "@/components/docs/prose"
import { Docs, contrast, mount } from "./page.tsx"

/** A page's Markdown, parsed as the engine parses it and drawn as a docs page draws it. */
function Written({ lines }: { lines: string[] }) {
  return (
    <Docs>
      <article style={{ maxWidth: 736, padding: 20 }}>
        <DocsDocument
          document={parseMarkdown(lines.join("\n"), { extensions })}
          components={proseComponents}
          directives={{ ...proseDirectives, ...anatomyDirectives }}
        />
      </article>
    </Docs>
  )
}

const DIALOG =
  "Dialog.Root|no element[Dialog.Trigger,Dialog.Portal|no element · at the end of body[Dialog.Backdrop,Dialog.Popup[Dialog.Title,Dialog.Description|optional,Dialog.Close|optional · once for each]]]"

const one = <E extends Element = HTMLElement>(selector: string) =>
  document.querySelector<E>(selector)!
const all = (selector: string) => [
  ...document.querySelectorAll<HTMLElement>(selector),
]
const style = (element: Element) => getComputedStyle(element)
const box = (element: Element) => element.getBoundingClientRect()
const row = (label: string) =>
  all("li").find(
    (part) => part.querySelector(":scope > span > code")!.textContent === label
  )!
const name = (label: string) =>
  row(label).querySelector(":scope > span > code")!

it("draws each part as a row, indented under the part that holds it", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Written
      lines={[
        "Before.",
        "",
        `<!-- ::anatomy tree="${DIALOG}" rest="Dialog.Viewport, Dialog.Handle" -->`,
        "",
        "After.",
      ]}
    />
  )
  const figure = one("figure")
  expect(figure.getAttribute("aria-label")).toBe("Anatomy")
  // None of a browser's own margins round a figure.
  expect(style(figure).marginLeft).toBe("0px")
  expect(all("li")).toHaveLength(8)
  // The outline is the markup: lists in lists, still lists without their markers.
  expect(all("ul").map((list) => list.getAttribute("role"))).toEqual([
    "list",
    "list",
    "list",
    "list",
  ])
  expect(style(one("ul")).listStyleType).toBe("none")
  expect(row("Dialog.Popup").parentElement!.closest("li")).toBe(
    row("Dialog.Portal")
  )
  // A row a part, one under the other in the order they are written.
  const order = [
    "Dialog.Root",
    "Dialog.Trigger",
    "Dialog.Portal",
    "Dialog.Backdrop",
    "Dialog.Popup",
    "Dialog.Title",
    "Dialog.Description",
    "Dialog.Close",
  ]
  const tops = order.map((label) => box(name(label)).top)
  expect(tops).toEqual([...tops].sort((a, b) => a - b))
  expect(new Set(tops).size).toBe(8)
  // Each level is further in than the one that holds it, and siblings start together.
  const left = (label: string) => Math.round(box(name(label)).left)
  expect(left("Dialog.Trigger")).toBeGreaterThan(left("Dialog.Root"))
  expect(left("Dialog.Backdrop")).toBeGreaterThan(left("Dialog.Trigger"))
  expect(left("Dialog.Title")).toBeGreaterThan(left("Dialog.Popup"))
  expect(left("Dialog.Description")).toBe(left("Dialog.Title"))
  expect(left("Dialog.Popup")).toBe(left("Dialog.Backdrop"))

  // A guide runs down from a part to the parts it holds, with a tick across to each name; the
  // last of them ends the guide at its tick. The outermost part has none.
  const guide = (label: string) => getComputedStyle(row(label), "::after")
  const tick = (label: string) => getComputedStyle(row(label), "::before")
  expect(tick("Dialog.Root").content).toBe("none")
  expect(tick("Dialog.Trigger").content).toBe('""')
  expect(tick("Dialog.Trigger").borderTopWidth).toBe("1px")
  expect(guide("Dialog.Trigger").borderLeftWidth).toBe("1px")
  expect(parseFloat(guide("Dialog.Trigger").height)).toBeGreaterThan(20)
  expect(guide("Dialog.Close").height).toBe("14px")

  // A part with no element of its own has its name in a dashed pill; the others have none.
  expect(style(name("Dialog.Root")).borderTopStyle).toBe("dashed")
  expect(style(name("Dialog.Portal")).borderTopStyle).toBe("dashed")
  expect(style(name("Dialog.Popup")).borderTopWidth).toBe("0px")

  // What is true of a part is beside its name, each note a pill of its own.
  const notes = (label: string) =>
    [...row(label).querySelectorAll(":scope > span > span")].map(
      (note) => note.textContent
    )
  expect(notes("Dialog.Trigger")).toEqual([])
  expect(notes("Dialog.Description")).toEqual(["optional"])
  expect(notes("Dialog.Close")).toEqual(["optional", "once for each"])
  const [first, second] = [
    ...row("Dialog.Close").querySelectorAll(":scope > span > span"),
  ]
  expect(box(second!).left).toBeGreaterThan(box(first!).right)
  expect(box(second!).top).toBe(box(first!).top)
  expect(style(first!).boxShadow).not.toBe("none")
  expect(style(name("Dialog.Close")).fontFamily).toContain("monospace")

  // The caption says how to read it, and the parts it does not hold are listed under it.
  expect(one("figcaption").textContent).toBe(
    "Each row is a part, written inside the part it is indented under. A dashed name is a part that draws no element of its own. Parts this outline does not hold:"
  )
  expect(
    all("figcaption + div > code").map((chip) => chip.textContent)
  ).toEqual(["Dialog.Viewport", "Dialog.Handle"])
})

it("names no missing parts when the picture holds them all", async () => {
  await mount(
    <Written lines={['<!-- ::anatomy tree="Switch.Root[Switch.Thumb]" -->']} />
  )
  expect(one("figcaption").textContent).toBe(
    "Each row is a part, written inside the part it is indented under. A dashed name is a part that draws no element of its own."
  )
  expect(document.querySelector("figcaption + div")).toBeNull()
})

it("scrolls a deep tree in its own box on a phone, and never the page", async () => {
  await browser.viewport(390, 800)
  const deep = Array.from(
    { length: 9 },
    (_, at) => `Navigation.LevelNumber${at}|once for each`
  )
  await mount(
    <Written
      lines={[
        `<!-- ::anatomy tree="${deep.join("[")}${"]".repeat(deep.length - 1)}" -->`,
      ]}
    />
  )
  expect(document.documentElement.scrollWidth).toBe(390)
  const figure = one("figure")
  expect(figure.scrollWidth).toBeGreaterThan(figure.clientWidth)
  expect(style(figure).overflowX).toBe("auto")
  // No name is cut or broken to fit: the innermost row holds its name and its note on one line.
  const last = all("li").at(-1)!
  expect(box(last.querySelector("code")!).height).toBeLessThan(20)
  expect(box(last.querySelector("span > span")!).top).toBeLessThan(
    box(last.querySelector("code")!).bottom
  )
})

it("draws nothing for no tree, and says a tree whose brackets do not match", async () => {
  const { render } = await mount(
    <Written lines={["Before.", "", "<!-- ::anatomy -->", "", "After."]} />
  )
  expect(document.querySelector("figure")).toBeNull()
  expect(document.querySelector("[data-problem]")).toBeNull()

  render(
    <Written
      lines={[
        '<!-- ::anatomy tree="Menu.Root[Menu.Trigger,Menu.Popup[Menu.Item" -->',
      ]}
    />
  )
  await expect
    .poll(() => document.querySelector("[data-problem]")?.textContent)
    .toBe("The anatomy could not be read whole. A [ in tree is never closed.")
  expect(all("[data-problem] code").map((code) => code.textContent)).toEqual([
    "[",
    "tree",
  ])
  expect(style(one("[data-problem] code")).fontFamily).toContain("monospace")
  // What was read is drawn under it.
  expect(all("li code").map((label) => label.textContent)).toEqual([
    "Menu.Root",
    "Menu.Trigger",
    "Menu.Popup",
    "Menu.Item",
  ])
  expect(box(one("figure")).top - box(one("[data-problem]")).bottom).toBe(16)

  // Nothing but a stray bracket: the problem alone.
  render(<Written lines={['<!-- ::anatomy tree="]" -->']} />)
  await expect
    .poll(() => document.querySelector("[data-problem]")?.textContent)
    .toBe("The anatomy could not be read whole. A ] in tree closes nothing.")
  expect(document.querySelector("figure")).toBeNull()
})

it("says its words in a site's own language", async () => {
  await mount(
    <Docs>
      <Anatomy
        tree="A[B"
        rest="C"
        words={{
          label: "Anatomi",
          caption: "Setiap baris adalah satu bagian.",
          rest: "Tidak digambar:",
          problem: "Anatomi tidak terbaca utuh.",
        }}
      />
    </Docs>
  )
  expect(one("figure").getAttribute("aria-label")).toBe("Anatomi")
  expect(one("figcaption").textContent).toBe(
    "Setiap baris adalah satu bagian. Tidak digambar:"
  )
  expect(one("[data-problem]").textContent).toContain(
    "Anatomi tidak terbaca utuh."
  )
})

it("is readable by day and by night", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Written
      lines={[
        `<!-- ::anatomy tree="${DIALOG}" rest="Dialog.Viewport" -->`,
        "",
        '<!-- ::anatomy tree="]" -->',
      ]}
    />
  )
  // The figure is on the page's own ground, and every row is see-through to it.
  expect(style(one("figure")).backgroundColor).toBe(
    style(document.documentElement).backgroundColor
  )
  expect(style(one("li")).backgroundColor).toBe("rgba(0, 0, 0, 0)")
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    const texts = [
      ...all("li > span > *"),
      one("figcaption"),
      one("figcaption + div > code"),
      one("[data-problem]"),
    ]
    expect(texts.length).toBeGreaterThan(12)
    for (const element of texts)
      await expect
        .poll(() => contrast(element), {
          message: `${scheme}: ${element.textContent!.slice(0, 30)}`,
        })
        .toBeGreaterThanOrEqual(4.5)
  }
})
