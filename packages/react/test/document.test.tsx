import { useState } from "react"
import type { ReactNode } from "react"
import { extensions } from "@kirana-docs/core/markdown"
import type { PageMeta } from "@kirana-docs/core/types"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { expect, it } from "vite-plus/test"
import { page, userEvent } from "vite-plus/test/browser"

import { DocsDocument, usePage } from "../src/document.tsx"
import type { Directives } from "../src/document.tsx"
import { mount } from "./mount.tsx"

/** A page as the engine parses it, directives and all. */
const parsed = (...lines: string[]) =>
  parseMarkdown(lines.join("\n"), { extensions })

const PAGE: PageMeta = {
  href: "/docs/tokens",
  title: "Tokens",
  description: "Name a design decision once.",
  section: "styling",
  order: 1,
}

function Badge({ label, count }: { label: string; count?: string }) {
  return (
    <strong data-count={count}>
      {label} on {usePage()?.title ?? "no page"}
    </strong>
  )
}

function Steps({ children }: { children?: ReactNode }) {
  return <section aria-label="Steps">{children}</section>
}

/** Holds a count, so a remount shows: it would start again from nothing. */
function Counter() {
  const [count, setCount] = useState(0)
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      Pressed {count}
    </button>
  )
}

it("draws the document with the frame's components and the site's directives", async () => {
  mount(
    <DocsDocument
      document={parsed(
        "# Tokens",
        "",
        "Name a decision.",
        "",
        '<!-- ::badge label="New" count="2" -->',
        "",
        "<!-- ::start:steps -->",
        "",
        "## Install",
        "",
        "<!-- ::end:steps -->"
      )}
      components={{
        h2: (props) => <h2 {...props} data-frame="" />,
      }}
      directives={{ badge: Badge, steps: Steps }}
      page={PAGE}
    />
  )
  await expect
    .element(page.getByRole("heading", { level: 1 }))
    .toHaveTextContent("Tokens")
  // A directive is given its attributes, and the page it is on.
  const badge = page.getByText("New on Tokens")
  await expect.element(badge).toHaveAttribute("data-count", "2")
  // A block directive is given what it wraps, drawn with the frame's own heading.
  const step = page
    .getByRole("region", { name: "Steps" })
    .getByRole("heading", { level: 2 })
  await expect.element(step).toHaveTextContent("Install")
  await expect.element(step).toHaveAttribute("data-frame", "")
})

it("says so on the page where a directive is not registered", async () => {
  const { render } = mount(
    <DocsDocument document={parsed('<!-- ::chart of="sales" -->')} />
  )
  await expect
    .element(
      page.getByText(
        'Unknown directive "chart": register it in the document\'s directives.'
      )
    )
    .toBeInTheDocument()
  expect(
    document
      .querySelector("[data-unknown-directive]")
      ?.getAttribute("data-unknown-directive")
  ).toBe("chart")

  // A frame draws the notice its own way, and outside a docs page there is no page.
  render(
    <DocsDocument
      document={parsed(
        "<!-- ::chart -->",
        "",
        '<!-- ::badge label="Draft" -->'
      )}
      directives={{ badge: Badge }}
      unknown={({ name }) => <mark>no {name}</mark>}
    />
  )
  await expect.element(page.getByText("no chart")).toBeInTheDocument()
  await expect.element(page.getByText("Draft on no page")).toBeInTheDocument()
})

it("keeps a directive's own state when the page is drawn again with a registry written anew", async () => {
  const shown = parsed("<!-- ::counter -->")
  function Site({ note }: { note: string }) {
    // A new object on every render, as a site that builds its registry inline gives.
    const directives: Directives = { counter: Counter }
    return (
      <>
        <p>{note}</p>
        <DocsDocument document={shown} directives={directives} />
      </>
    )
  }
  const { render } = mount(<Site note="first" />)
  await userEvent.click(page.getByRole("button", { name: "Pressed 0" }))
  await userEvent.click(page.getByRole("button", { name: "Pressed 1" }))
  render(<Site note="second" />)
  await expect.element(page.getByText("second")).toBeInTheDocument()
  await expect
    .element(page.getByRole("button", { name: "Pressed 2" }))
    .toBeInTheDocument()
})
