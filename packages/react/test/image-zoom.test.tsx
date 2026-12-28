import { useState } from "react"
import { expect, it } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { useImageZoom } from "../src/image-zoom.ts"
import { mount } from "./mount.tsx"

const file = (width: number, height: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"/>`
  )}`
const LARGE = file(1600, 800)
const SMALL = file(200, 100)

function Picture({ src }: { src: string }) {
  const zoom = useImageZoom()
  return (
    <>
      <img
        ref={zoom.image}
        src={src}
        alt="A picture"
        style={{ maxWidth: "100%", display: "block" }}
        {...(zoom.zoomable ? { onClick: zoom.show, tabIndex: -1 } : {})}
      />
      {zoom.zoomable ? <button onClick={zoom.show}>Enlarge</button> : null}
      {zoom.open ? (
        <dialog ref={zoom.dialog} onClose={zoom.onClose} onClick={zoom.onClick}>
          <img src={src} alt="" width={100} height={50} />
          <button>Close</button>
        </dialog>
      ) : null}
    </>
  )
}

const button = (name: string) =>
  [...document.querySelectorAll("button")].find(
    (each) => each.textContent === name
  )
const picture = () => document.querySelector("img")!
const dialog = () => document.querySelector("dialog")

it("opens a picture whose file is larger than it is drawn, and closes it on Escape", async () => {
  mount(
    <div style={{ width: 400 }}>
      <Picture src={LARGE} />
    </div>
  )
  await expect.poll(() => button("Enlarge")).toBeDefined()
  button("Enlarge")!.focus()
  await userEvent.keyboard("{Enter}")
  await expect.poll(() => dialog()?.matches(":modal")).toBe(true)
  expect(document.activeElement).toBe(button("Close"))
  // The page behind does not scroll.
  await expect
    .poll(() => document.documentElement.style.overflow)
    .toBe("hidden")

  await userEvent.keyboard("{Escape}")
  await expect.poll(dialog).toBeNull()
  expect(document.activeElement).toBe(button("Enlarge"))
  expect(document.documentElement.style.overflow).toBe("")
})

it("closes on a press on its button or on the ground, and not on the picture", async () => {
  mount(
    <div style={{ width: 400 }}>
      <Picture src={LARGE} />
      <div style={{ height: 4000 }} />
    </div>
  )
  await expect.poll(() => button("Enlarge")).toBeDefined()
  await userEvent.click(picture())
  await expect.poll(dialog).not.toBeNull()
  await userEvent.click(dialog()!.querySelector("img")!)
  expect(dialog()!.open).toBe(true)
  await userEvent.click(button("Close")!)
  await expect.poll(dialog).toBeNull()
  // The press focused the picture, and the focus is back on it.
  expect(document.activeElement).toBe(picture())

  await userEvent.click(picture())
  await expect.poll(dialog).not.toBeNull()
  await userEvent.click(dialog()!, { position: { x: 2, y: 2 } })
  await expect.poll(dialog).toBeNull()
})

it("keeps the room of the page's scrollbar while the picture is open", async () => {
  mount(
    <div style={{ width: 400 }}>
      <Picture src={LARGE} />
    </div>
  )
  await expect.poll(() => button("Enlarge")).toBeDefined()
  // Headless Chromium lays its scrollbars over the page: a window wider than the page's root is
  // what a scrollbar that takes room looks like.
  const root = document.documentElement
  root.style.width = "calc(100vw - 15px)"
  Object.defineProperty(root, "clientWidth", {
    configurable: true,
    value: window.innerWidth - 15,
  })
  try {
    button("Enlarge")!.click()
    await expect.poll(() => root.style.overflow).toBe("hidden")
    expect(root.style.scrollbarGutter).toBe("stable")
    dialog()!.close()
    await expect.poll(dialog).toBeNull()
    expect(root.style.scrollbarGutter).toBe("")
  } finally {
    Reflect.deleteProperty(root, "clientWidth")
    root.style.width = ""
  }
})

it("does not open a picture already as large as its file, until there is less room", async () => {
  function Narrowing() {
    const [width, setWidth] = useState(400)
    return (
      <div style={{ width }}>
        <Picture src={SMALL} />
        <button onClick={() => setWidth(100)}>Narrow</button>
      </div>
    )
  }
  mount(<Narrowing />)
  await expect.poll(() => picture()?.naturalWidth).toBe(200)
  await new Promise((done) => requestAnimationFrame(done))
  expect(button("Enlarge")).toBeUndefined()
  await userEvent.click(button("Narrow")!)
  await expect.poll(() => button("Enlarge")).toBeDefined()
})

it("leaves a picture in a link or in a button alone", async () => {
  mount(
    <div style={{ width: 400 }}>
      <a href="#x">
        <Picture src={LARGE} />
      </a>
    </div>
  )
  await expect.poll(() => picture()?.naturalWidth).toBe(1600)
  await new Promise((done) => requestAnimationFrame(done))
  expect(button("Enlarge")).toBeUndefined()
})
