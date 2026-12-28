/**
 * The parts a page holds, on a server: a folded block as it starts, a picture that opens nothing
 * until the page knows its size, and the notice every reader is sent.
 */
import type { ReactNode } from "react"
import { extensions } from "@kirana-docs/core/markdown"
import { parseMarkdown } from "@tanstack/markdown/parser"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vite-plus/test"

import { useBanner } from "../../src/banner.ts"
import { useDetailsTarget, useDetailsTitle } from "../../src/details.ts"
import { DocsDocument } from "../../src/document.tsx"
import { useImageZoom } from "../../src/image-zoom.ts"
import { useCards } from "../../src/lists.ts"

function Details({ children }: { children?: ReactNode }) {
  const { title, body } = useDetailsTitle(children)
  return (
    <details ref={useDetailsTarget()}>
      <summary>{title}</summary>
      {body}
    </details>
  )
}
function Cards({ children }: { children?: ReactNode }) {
  return useCards(children).map(({ href, title }) => (
    <b key={href}>
      {href} {title}
    </b>
  ))
}

it("renders a folded block and a list of cards from a page's Markdown", () => {
  const lines = [
    "<!-- ::start:details -->",
    "**Why**",
    "",
    "Because.",
    "<!-- ::end:details -->",
    "",
    "<!-- ::start:cards -->",
    "- [One](/docs/one)",
    "<!-- ::end:cards -->",
  ]
  expect(
    renderToStaticMarkup(
      <DocsDocument
        document={parseMarkdown(lines.join("\n"), { extensions })}
        directives={{ details: Details, cards: Cards }}
      />
    )
  ).toBe(
    "<details><summary>Why</summary><p>Because.</p></details><b>/docs/one One</b>"
  )
})

it("renders a notice as not dismissed, and a picture as not to be opened", () => {
  function Parts() {
    const { dismissed } = useBanner("one")
    const { zoomable, open } = useImageZoom()
    return <b>{[dismissed, zoomable, open].join(" ")}</b>
  }
  expect(renderToStaticMarkup(<Parts />)).toBe("<b>false false false</b>")
})
