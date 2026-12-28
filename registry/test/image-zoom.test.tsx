import { extensions } from "@kirana-docs/core/markdown"
import { DocsDocument } from "@kirana-docs/react/document"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { expect, it } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import { ZoomImage, imageZoomComponents } from "@/components/docs/image-zoom"
import { proseComponents } from "@/components/docs/prose"
import { Docs, contrast, mount, styled } from "./page.tsx"

/** 1600 by 900. */
const PICTURE = "/test/picture.svg"

/** A page's Markdown, parsed as the engine parses it and drawn as a docs page draws it. */
function Written({ lines }: { lines: string[] }) {
  return (
    <Docs>
      <article style={{ maxWidth: 736, padding: 20 }}>
        <DocsDocument
          document={parseMarkdown(lines.join("\n"), { extensions })}
          components={{ ...proseComponents, ...imageZoomComponents }}
        />
      </article>
    </Docs>
  )
}

const LINES = ["Before.", "", `![The parts](${PICTURE})`, "", "After."]

const picture = () => document.querySelector<HTMLImageElement>("article img")!
const trigger = () => document.querySelector("article button")
const dialog = () => document.querySelector("dialog")
const large = () => dialog()!.querySelector("img")!
const close = () => dialog()!.querySelector("button")!
const style = (element: Element) => getComputedStyle(element)
const box = (element: Element) => element.getBoundingClientRect()
const ready = () => expect.poll(trigger).not.toBeNull()

it("draws the picture as the prose does, with a button over it that says what it opens", async () => {
  await browser.viewport(1280, 800)
  await mount(<Written lines={LINES} />)
  await ready()
  expect(picture().alt).toBe("The parts")
  expect(box(picture()).width).toBe(696)
  expect(trigger()!.getAttribute("aria-label")).toBe(
    "Enlarge the picture: The parts"
  )
  expect(box(trigger()!).toJSON()).toEqual(box(picture()).toJSON())
  // The pointer reaches the picture itself, to save it or to copy it.
  const { left, top } = box(picture())
  expect(document.elementFromPoint(left + 50, top + 50)).toBe(picture())
  expect(style(picture()).cursor).toBe("zoom-in")
})

it("opens larger from the keyboard, and gives the focus back on Escape", async () => {
  await browser.viewport(1280, 800)
  await mount(<Written lines={LINES} />)
  await ready()
  await userEvent.tab()
  expect(document.activeElement).toBe(trigger())
  expect(style(trigger()!).outlineStyle).not.toBe("none")
  await userEvent.keyboard("{Enter}")
  await expect.poll(dialog).not.toBeNull()
  await styled()
  expect(dialog()!.matches(":modal")).toBe(true)
  expect(dialog()!.getAttribute("aria-label")).toBe("The parts")
  // As large as the window allows, in its own shape, clear of the button that closes it.
  await expect.poll(() => box(large()).width).toBeGreaterThan(1200)
  expect(box(large()).width / box(large()).height).toBeCloseTo(16 / 9, 1)
  expect(box(large()).bottom).toBeLessThanOrEqual(800)
  expect(box(close()).bottom).toBeLessThanOrEqual(box(large()).top)
  expect(box(close()).width).toBe(44)
  expect(box(close()).height).toBe(44)
  await userEvent.keyboard("{Escape}")
  await expect.poll(dialog).toBeNull()
  expect(document.activeElement).toBe(trigger())
})

it("opens on a press, and closes on the ground or on its button", async () => {
  await browser.viewport(1280, 800)
  await mount(<Written lines={LINES} />)
  await ready()
  await userEvent.click(picture())
  await expect.poll(dialog).not.toBeNull()
  await styled()
  await userEvent.click(large())
  expect(dialog()!.open).toBe(true)
  await userEvent.click(close())
  await expect.poll(dialog).toBeNull()
  expect(document.activeElement).toBe(picture())
  await userEvent.click(picture())
  await expect.poll(dialog).not.toBeNull()
  await styled()
  await userEvent.click(dialog()!, { position: { x: 4, y: 4 } })
  await expect.poll(dialog).toBeNull()
})

it("never draws a picture past its file's size, and opens none already that large", async () => {
  await browser.viewport(1900, 1200)
  await mount(<Written lines={LINES} />)
  await ready()
  await userEvent.click(picture())
  await expect.poll(dialog).not.toBeNull()
  await expect.poll(() => box(large()).width).toBe(1600)
  dialog()!.close()

  await mount(
    <div id="own" style={{ width: 1700 }}>
      <ZoomImage src={PICTURE} />
    </div>
  )
  const own = document.querySelector<HTMLImageElement>("#own img")!
  await expect.poll(() => own.naturalWidth).toBe(1600)
  await styled()
  expect(document.querySelector("#own button")).toBeNull()
  expect(style(own).cursor).toBe("auto")
})

it("leaves a picture inside a link to the link", async () => {
  await mount(
    <Written lines={[`[![The parts](${PICTURE})](/docs/parts)`, ...LINES]} />
  )
  await ready()
  const link = document.querySelector("article a")!
  expect(link.querySelector("img")!.naturalWidth).toBe(1600)
  expect(link.querySelector("button")).toBeNull()
})

it("names a picture with no text of its own, in a site's words", async () => {
  await mount(
    <div style={{ width: 400 }}>
      <ZoomImage
        src={PICTURE}
        words={{ open: "Bild vergrößern", close: "Schließen" }}
      />
    </div>
  )
  const button = () => document.querySelector("button")
  await expect.poll(button).not.toBeNull()
  expect(button()!.getAttribute("aria-label")).toBe("Bild vergrößern")
  button()!.click()
  await expect.poll(dialog).not.toBeNull()
  expect(dialog()!.getAttribute("aria-label")).toBe("Bild vergrößern")
  expect(close().getAttribute("aria-label")).toBe("Schließen")
})

it.each(["ltr", "rtl"])("fits a phone, day and night (%s)", async (dir) => {
  document.documentElement.dir = dir
  await browser.viewport(390, 800)
  await mount(<Written lines={LINES} />)
  await ready()
  expect(document.documentElement.scrollWidth).toBe(390)
  await userEvent.click(picture())
  await expect.poll(dialog).not.toBeNull()
  await styled()
  await expect.poll(() => box(large()).width).toBe(358)
  // The button is at the line's end, whichever way it runs.
  expect(dir === "rtl" ? box(close()).left : 390 - box(close()).right).toBe(8)
  for (const scheme of ["light", "dark"]) {
    document.documentElement.style.colorScheme = scheme
    await expect
      .poll(() => contrast(close(), dialog()!), { message: scheme })
      .toBeGreaterThanOrEqual(4.5)
  }
})
