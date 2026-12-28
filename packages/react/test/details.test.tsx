import type { ReactNode } from "react"
import { extensions } from "@kirana-docs/core/markdown"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { afterEach, expect, it, vi } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { useDetailsTarget, useDetailsTitle } from "../src/details.ts"
import { DocsDocument } from "../src/document.tsx"
import { mount } from "./mount.tsx"

function Details({ children }: { children?: ReactNode }) {
  const ref = useDetailsTarget()
  const { title, heading, body } = useDetailsTitle(children)
  return (
    <details ref={ref}>
      <summary id={heading?.id} data-tag={heading?.tag}>
        {title ?? "No title"}
      </summary>
      <div>{body}</div>
    </details>
  )
}

const start = location.href
afterEach(() => window.history.replaceState(null, "", start))

/** The block's lines in a page, with room above it to scroll. */
async function drawn(...lines: string[]) {
  mount(
    <>
      <p>
        <a href="#inside">Inside</a> <a href="#other">Other</a>{" "}
        <a href="/elsewhere#inside">Elsewhere</a> <button>Not a link</button>
      </p>
      <h2 id="other">Other</h2>
      <div style={{ height: 2000 }} />
      <DocsDocument
        document={parseMarkdown(
          ["<!-- ::start:details -->", ...lines, "<!-- ::end:details -->"].join(
            "\n"
          ),
          { extensions }
        )}
        directives={{ details: Details }}
      />
      <div style={{ height: 2000 }} />
    </>
  )
  await expect.poll(() => document.querySelector("details")).not.toBeNull()
  return document.querySelector("details")!
}
const link = (name: string) =>
  [...document.querySelectorAll("a")].find((a) => a.textContent === name)!

const INSIDE = ["**A title**", "", "### Inside", "", "Text."]

it("takes a line of bold text as the title, and leaves the rest", async () => {
  const details = await drawn("**A `code` title**", "", "Text.", "", "More.")
  const summary = details.querySelector("summary")!
  expect(summary.textContent).toContain("title")
  expect(summary.querySelector("strong")).toBeNull()
  expect(summary.dataset.tag).toBeUndefined()
  expect(details.querySelector("div")!.textContent).toBe("Text.More.")
})

it("takes a heading as the title, with its id and its level", async () => {
  const details = await drawn("### What it writes", "", "Text.")
  const summary = details.querySelector("summary")!
  expect(summary.textContent).toBe("What it writes")
  expect(summary.id).toBe("what-it-writes")
  expect(summary.dataset.tag).toBe("h3")
  expect(details.querySelector("h3")).toBeNull()
})

it.each([
  ["text", "Plain text.", "Plain text."],
  ["bold text in a sentence", "**Bold** and more.", "Bold and more."],
  ["a list", "- one", "one"],
])("has no title when it starts with %s", async (_, line, text) => {
  const details = await drawn(line)
  expect(details.querySelector("summary")!.textContent).toBe("No title")
  expect(details.querySelector("div")!.textContent).toBe(text)
})

it("opens for the address the page has when it is drawn, and scrolls to it", async () => {
  // Set as a router sets it: the browser goes nowhere by itself.
  window.history.replaceState(null, "", "#inside")
  const details = await drawn(...INSIDE)
  await expect.poll(() => details.open).toBe(true)
  const top = () =>
    document.getElementById("inside")!.getBoundingClientRect().top
  await expect.poll(() => Math.abs(top())).toBeLessThan(2)
})

it("opens before the page moves when a link to something inside is pressed", async () => {
  const details = await drawn(...INSIDE)
  // A router's link: it changes the address itself, and the browser is not asked to go there.
  const target = document.getElementById("inside")!
  const seen = vi.fn()
  document.addEventListener(
    "click",
    (event) => {
      event.preventDefault()
      seen(details.open, target.checkVisibility())
    },
    { once: true }
  )
  link("Inside").focus()
  await userEvent.keyboard("{Enter}")
  expect(seen).toHaveBeenCalledExactlyOnceWith(true, true)
})

it("opens when the address changes to something inside it", async () => {
  const details = await drawn(...INSIDE)
  window.history.replaceState(null, "", "#inside")
  window.dispatchEvent(new HashChangeEvent("hashchange"))
  expect(details.open).toBe(true)
  expect(window.scrollY).toBeGreaterThan(1000)
})

it("opens for a name an address encodes, and takes one that is no encoding", async () => {
  const details = await drawn("**A title**", "", "### 見出し", "", "Text.")
  details.querySelector("h3")!.id = "見出し"
  const go = (hash: string) => {
    window.history.replaceState(null, "", hash)
    window.dispatchEvent(new HashChangeEvent("hashchange"))
  }
  go("#100%")
  expect(details.open).toBe(false)
  go("#見出し")
  expect(window.location.hash).toContain("%")
  expect(details.open).toBe(true)
})

it("stays folded for a press on anything else", async () => {
  const details = await drawn(...INSIDE)
  const stay = (event: Event) => event.preventDefault()
  document.addEventListener("click", stay)
  await userEvent.click(link("Other"))
  await userEvent.click(link("Elsewhere"))
  await userEvent.click(document.querySelector("button")!)
  document.removeEventListener("click", stay)
  expect(details.open).toBe(false)
})

it("reveals nothing through a ref no one took", async () => {
  function Bare() {
    useDetailsTarget()
    return <p>Bare</p>
  }
  mount(<Bare />)
  await expect.poll(() => document.querySelector("p")?.textContent).toBe("Bare")
})
