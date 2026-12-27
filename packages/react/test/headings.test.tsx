import { expect, it } from "vite-plus/test"

import { useActiveHeading, useHeadingMark } from "../src/headings.ts"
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

/** A table of contents as a frame draws it: entries 30 px tall, the mark at the list's top. */
function Contents({
  active,
  entries = ["one", "two", "three"],
  bare = false,
}: {
  active?: string
  entries?: readonly string[]
  bare?: boolean
}) {
  const { list, mark } = useHeadingMark<HTMLDivElement, HTMLSpanElement>(active)
  if (bare) return <p>Nothing to mark</p>
  return (
    <div ref={list} data-list style={{ position: "relative", width: 200 }}>
      <span ref={mark} data-mark style={{ position: "absolute", top: 0 }} />
      {entries.map((id) => (
        <a
          key={id}
          href={`#${id}`}
          data-heading={id}
          style={{ display: "block", lineHeight: "30px" }}
        >
          {id === "two" ? "A second entry that is long enough to wrap" : id}
        </a>
      ))}
    </div>
  )
}

const markOf = () => document.querySelector<HTMLElement>("[data-mark]")!
const middle = (id: string) => {
  const entry = document.querySelector<HTMLElement>(`[data-heading="${id}"]`)!
  return `0px ${entry.offsetTop + entry.offsetHeight / 2}px`
}

it("puts the mark at the middle of the active entry, and takes it away with no entry", async () => {
  const { render } = mount(<Contents />)
  await expect.poll(() => document.querySelector("[data-list]")).not.toBeNull()
  expect(markOf().dataset).not.toHaveProperty("shown")
  expect(markOf().dataset).not.toHaveProperty("placed")

  render(<Contents active="one" />)
  await expect.poll(() => markOf().dataset.placed).toBe("")
  expect(markOf().dataset.shown).toBe("")
  expect(markOf().style.translate).toBe("0px 15px")

  render(<Contents active="three" />)
  await expect.poll(() => markOf().style.translate).toBe(middle("three"))
  expect(markOf().dataset.placed).toBe("")

  // A heading the list has no entry for: no mark, and the next one is not slid into.
  render(<Contents active="gone" />)
  await expect.poll(() => markOf().dataset.shown).toBeUndefined()
  expect(markOf().dataset.placed).toBeUndefined()

  render(<Contents active="two" />)
  await expect.poll(() => markOf().dataset.placed).toBe("")
  expect(markOf().style.translate).toBe(middle("two"))
})

it("follows its entry when the list's lines wrap anew", async () => {
  mount(<Contents active="three" />)
  await expect.poll(() => markOf().dataset.placed).toBe("")
  const wide = markOf().style.translate
  expect(wide).toBe(middle("three"))

  document.querySelector<HTMLElement>("[data-list]")!.style.width = "80px"
  await expect.poll(() => markOf().style.translate).not.toBe(wide)
  expect(markOf().style.translate).toBe(middle("three"))
})

it("marks a list from the render that draws it, and entries that stand elsewhere", async () => {
  const { render } = mount(<Contents active="three" bare />)
  await expect
    .poll(() => document.body.textContent)
    .toContain("Nothing to mark")

  // The list comes with no change of heading, and is marked at once.
  render(<Contents active="three" />)
  await expect.poll(() => markOf()?.dataset.placed).toBe("")
  const third = markOf().style.translate
  expect(third).toBe(middle("three"))

  // Another page's entries, the same heading among them at another place.
  render(<Contents active="three" entries={["three", "one"]} />)
  await expect.poll(() => markOf().style.translate).not.toBe(third)
  expect(markOf().style.translate).toBe("0px 15px")
})

it("leaves a list alone with no mark in it, and stops watching one that is gone", async () => {
  function Unmarked() {
    const { list } = useHeadingMark<HTMLDivElement>("one")
    return (
      <div ref={list} data-list>
        <a data-heading="one">One</a>
      </div>
    )
  }
  const { render, unmount } = mount(<Unmarked />)
  await expect.poll(() => document.querySelector("[data-list]")).not.toBeNull()
  expect(document.querySelector("[data-list]")!.innerHTML).toBe(
    '<a data-heading="one">One</a>'
  )

  render(<Contents active="two" />)
  await expect.poll(() => markOf()?.dataset.placed).toBe("")
  const list = document.querySelector<HTMLElement>("[data-list]")!
  const mark = markOf()
  const placed = mark.style.translate
  unmount()
  document.body.append(list)
  list.style.width = "60px"
  await new Promise((resolve) => requestAnimationFrame(resolve))
  await new Promise((resolve) => requestAnimationFrame(resolve))
  expect(mark.style.translate).toBe(placed)
})
