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
const frame = (label: string) =>
  all("li").find(
    (part) => part.querySelector(":scope > span > code")!.textContent === label
  )!
const inside = (inner: Element, outer: Element) =>
  box(inner).left > box(outer).left &&
  box(inner).right < box(outer).right &&
  box(inner).top > box(outer).top &&
  box(inner).bottom < box(outer).bottom

it("draws each part as a frame inside the part that holds it", async () => {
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
  // The picture is the markup: lists in lists, still lists without their markers.
  expect(all("ul").map((list) => list.getAttribute("role"))).toEqual([
    "list",
    "list",
    "list",
    "list",
  ])
  expect(style(one("ul")).listStyleType).toBe("none")
  expect(frame("Dialog.Popup").parentElement!.closest("li")).toBe(
    frame("Dialog.Portal")
  )
  expect(inside(frame("Dialog.Trigger"), frame("Dialog.Root"))).toBe(true)
  expect(inside(frame("Dialog.Popup"), frame("Dialog.Portal"))).toBe(true)
  expect(inside(frame("Dialog.Title"), frame("Dialog.Popup"))).toBe(true)
  // Parts of one part are one under the other.
  expect(box(frame("Dialog.Description")).top).toBeGreaterThan(
    box(frame("Dialog.Title")).bottom
  )

  // A part with no element of its own has a dashed frame; the others a solid one.
  expect(style(frame("Dialog.Root")).borderTopStyle).toBe("dashed")
  expect(style(frame("Dialog.Portal")).borderTopStyle).toBe("dashed")
  expect(style(frame("Dialog.Popup")).borderTopStyle).toBe("solid")
  expect(style(frame("Dialog.Popup")).borderTopWidth).toBe("1px")

  // What is true of a part is beside its name, each note apart by a dot.
  const notes = (label: string) =>
    [...frame(label).querySelectorAll(":scope > span > span")].map((note) => [
      note.textContent,
      getComputedStyle(note, "::before").content,
    ])
  expect(notes("Dialog.Trigger")).toEqual([])
  expect(notes("Dialog.Description")).toEqual([["optional", "none"]])
  expect(notes("Dialog.Close")).toEqual([
    ["optional", "none"],
    ["once for each", '"·"'],
  ])
  expect(
    style(frame("Dialog.Close").querySelector("code")!).fontFamily
  ).toContain("monospace")

  // The caption says how to read it, and the parts it does not hold are listed under it.
  expect(one("figcaption").textContent).toBe(
    "Each frame is a part, written inside the part whose frame is around it. A dashed frame is a part that draws no element of its own. Parts this picture does not hold:"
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
    "Each frame is a part, written inside the part whose frame is around it. A dashed frame is a part that draws no element of its own."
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
  // No name is cut or broken to fit: the innermost frame holds its name on one line.
  const last = all("li").at(-1)!
  expect(box(last.querySelector("code")!).height).toBeLessThan(20)
  expect(last.scrollWidth).toBe(last.clientWidth)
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
          caption: "Setiap bingkai adalah satu bagian.",
          rest: "Tidak digambar:",
          problem: "Anatomi tidak terbaca utuh.",
        }}
      />
    </Docs>
  )
  expect(one("figure").getAttribute("aria-label")).toBe("Anatomi")
  expect(one("figcaption").textContent).toBe(
    "Setiap bingkai adalah satu bagian. Tidak digambar:"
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
  // The figure is on the page's own ground, and every frame is see-through to it.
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
