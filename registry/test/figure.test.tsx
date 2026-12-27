import { extensions } from "@kirana-docs/core/markdown"
import { DocsDocument } from "@kirana-docs/react/document"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { expect, it } from "vite-plus/test"
import { page as browser } from "vite-plus/test/browser"

import { MarkdownFigure, figureDirectives } from "@/components/docs/figure"
import { proseComponents } from "@/components/docs/prose"
import { Docs, contrast, mount } from "./page.tsx"

/** A picture of one colour, 800 by 400, as a file a site would serve. */
const file = (colour: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400"><rect width="800" height="400" fill="${colour}"/></svg>`
  )}`
const DAY = file("white")
const NIGHT = file("black")

/** A page's Markdown, parsed as the engine parses it and drawn as a docs page draws it. */
function Written({ lines }: { lines: string[] }) {
  return (
    <Docs>
      <article style={{ maxWidth: 736, padding: 20 }}>
        <DocsDocument
          document={parseMarkdown(lines.join("\n"), { extensions })}
          components={proseComponents}
          directives={figureDirectives}
        />
      </article>
    </Docs>
  )
}

const pictures = () => [...document.querySelectorAll<HTMLImageElement>("img")]
const style = (element: Element) => getComputedStyle(element)
const box = (element: Element) => element.getBoundingClientRect()
/** The files a reader sees: a picture that is not drawn takes no room. */
const shown = () =>
  pictures()
    .filter((picture) => box(picture).width > 0)
    .map((picture) => picture.getAttribute("src"))
const html = document.documentElement

it("draws a picture as wide as the text, with its caption under it", async () => {
  await browser.viewport(1280, 800)
  await mount(
    <Written
      lines={[
        "Before.",
        "",
        `<!-- ::figure light="${DAY}" alt="The parts of a dialog" caption="A dialog, by the Example authors." width="800" height="400" -->`,
        "",
        "After.",
      ]}
    />
  )
  const figure = document.querySelector("figure")!
  const [picture] = pictures()
  expect(pictures()).toHaveLength(1)
  expect(picture!.alt).toBe("The parts of a dialog")
  // The file's own size keeps the picture's room while it loads.
  expect(picture!.getAttribute("width")).toBe("800")
  expect(picture!.getAttribute("height")).toBe("400")
  await expect.poll(() => picture!.complete && picture!.naturalWidth).toBe(800)
  // None of a browser's own margins round a figure: the picture has the text's width.
  expect(box(figure).left).toBe(20)
  // Its line is inside that width, the picture in its own shape within it.
  expect(box(picture!).width).toBe(696)
  expect(box(picture!).height).toBe(349)
  expect(style(picture!).borderTopWidth).toBe("1px")
  expect(style(picture!).borderTopStyle).toBe("solid")
  expect(style(picture!).borderTopLeftRadius).not.toBe("0px")
  const caption = document.querySelector("figcaption")!
  expect(caption.textContent).toBe("A dialog, by the Example authors.")
  expect(box(caption).top).toBeGreaterThan(box(picture!).bottom)
  expect(style(caption).textAlign).toBe("center")
  // Clear of the text before and after it.
  const [before, after] = [...document.querySelectorAll("article p")]
  expect(box(figure).top - box(before!).bottom).toBeGreaterThanOrEqual(16)
  expect(box(after!).top - box(figure).bottom).toBeGreaterThanOrEqual(16)
})

it("shows the light or the dark file by the site's colour mode", async () => {
  await mount(
    <Written
      lines={[
        `<!-- ::figure light="${DAY}" dark="${NIGHT}" alt="A dialog" -->`,
      ]}
    />
  )
  expect(pictures()).toHaveLength(2)
  // Neither is fetched until it is drawn, so a reader loads the one they see.
  for (const picture of pictures()) {
    expect(picture.loading).toBe("lazy")
    expect(picture.alt).toBe("A dialog")
  }
  expect(document.querySelector("figcaption")).toBeNull()

  // A mode a reader chose decides, whatever their system says.
  html.dataset.mode = "dark"
  await expect.poll(shown).toEqual([NIGHT])
  html.dataset.mode = "light"
  await expect.poll(shown).toEqual([DAY])
  // With the system's mode, the system's scheme decides.
  html.dataset.mode = "system"
  const system = matchMedia("(prefers-color-scheme: dark)").matches
  await expect.poll(shown).toEqual([system ? NIGHT : DAY])
  delete html.dataset.mode
  await expect.poll(shown).toEqual([system ? NIGHT : DAY])
})

it("shows its one file in every mode, and nothing without a file", async () => {
  const { render } = await mount(
    <Docs>
      <article>
        <MarkdownFigure light={DAY} alt="A dialog" />
      </article>
    </Docs>
  )
  for (const mode of ["dark", "light", "system"]) {
    html.dataset.mode = mode
    await expect.poll(shown, { message: mode }).toEqual([DAY])
  }
  render(
    <Docs>
      <article>
        <MarkdownFigure dark={NIGHT} caption="No file by day." />
      </article>
    </Docs>
  )
  expect(document.querySelector("figure")).toBeNull()
})

it("fits a phone, its caption readable by day and by night", async () => {
  await browser.viewport(390, 800)
  await mount(
    <Written
      lines={[
        `<!-- ::figure light="${DAY}" dark="${NIGHT}" alt="" caption="A caption long enough to take two lines on a phone, which is where it wraps under the picture." width="800" height="400" -->`,
      ]}
    />
  )
  expect(html.scrollWidth).toBe(390)
  html.dataset.mode = "light"
  await expect.poll(shown).toEqual([DAY])
  const picture = pictures()[0]!
  // The picture keeps its shape at the phone's width.
  expect(box(picture).width).toBe(350)
  expect(box(picture).height).toBe(176)
  const caption = document.querySelector("figcaption")!
  expect(box(caption).height).toBeGreaterThan(20)
  for (const scheme of ["light", "dark"]) {
    html.style.colorScheme = scheme
    await expect
      .poll(() => contrast(caption), { message: scheme })
      .toBeGreaterThanOrEqual(4.5)
  }
})
