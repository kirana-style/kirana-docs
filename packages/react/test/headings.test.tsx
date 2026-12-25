import { expect, it } from "vite-plus/test"

import { useActiveHeading } from "../src/headings.ts"
import { mount } from "./mount.tsx"

const HEADINGS = [{ id: "one" }, { id: "two" }, { id: "three" }]

/** A long page: three headings 1,200 px apart, the last a short section before the page's end. */
function Page({
  headings = HEADINGS,
  offset,
}: {
  headings?: readonly { id: string }[]
  offset?: number
}) {
  const active = useActiveHeading(headings, offset)
  return (
    <main>
      <output style={{ position: "fixed", top: 0 }}>{active ?? "none"}</output>
      <div data-lead style={{ height: 400 }} />
      <h2 id="one">One</h2>
      <div style={{ height: 1200 }} />
      <h2 id="two">Two</h2>
      <div style={{ height: 1200 }} />
      <h2 id="three">Three</h2>
      <div style={{ height: 200 }} />
    </main>
  )
}

const shown = () => document.querySelector("output")?.textContent
const top = (id: string) =>
  document.getElementById(id)!.getBoundingClientRect().top + window.scrollY

it("follows the reader: nothing above the first heading, then the last one passed", async () => {
  mount(<Page />)
  await expect.poll(shown).toBe("none")

  window.scrollTo(0, top("one") - 100)
  await expect.poll(shown).toBe("one")

  // Still the first while the second is below the line.
  window.scrollTo(0, top("two") - 300)
  await expect.poll(() => window.scrollY).toBeGreaterThan(top("one"))
  expect(shown()).toBe("one")

  window.scrollTo(0, top("two") - 100)
  await expect.poll(shown).toBe("two")

  window.scrollTo(0, top("one") - 100)
  await expect.poll(shown).toBe("one")
})

it("gives the last heading at the page's end, which a short section never reaches", async () => {
  mount(<Page />)
  await expect.poll(shown).toBe("none")
  window.scrollTo(0, document.documentElement.scrollHeight)
  await expect.poll(shown).toBe("three")
  // It is the end that says so: the heading itself is still far below the line.
  expect(
    document.getElementById("three")!.getBoundingClientRect().top
  ).toBeGreaterThan(120)
})

it("takes the line from its second argument, and measures again when the window is resized", async () => {
  const { render } = mount(<Page offset={500} />)
  // 400 px down the page, the first heading is above a line at 500.
  await expect.poll(shown).toBe("one")

  render(<Page offset={120} />)
  await expect.poll(shown).toBe("none")

  document.querySelector<HTMLElement>("[data-lead]")!.style.height = "0px"
  window.dispatchEvent(new Event("resize"))
  await expect.poll(shown).toBe("one")
})

it("follows the headings it is given, and ignores one the page does not hold", async () => {
  const { render, unmount } = mount(
    <Page headings={[{ id: "gone" }, { id: "two" }]} />
  )
  await expect.poll(shown).toBe("none")
  window.scrollTo(0, top("two") - 100)
  await expect.poll(shown).toBe("two")

  // The same headings in a new array measure nothing again; other headings do.
  render(<Page headings={[{ id: "one" }]} />)
  await expect.poll(shown).toBe("one")

  render(<Page headings={[]} />)
  await expect.poll(shown).toBe("none")

  // Nothing listens once it is gone.
  unmount()
  window.scrollTo(0, 0)
  window.dispatchEvent(new Event("scroll"))
})
