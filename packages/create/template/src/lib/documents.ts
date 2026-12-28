import { createDocuments } from "@kirana-docs/core/pages"
import type { MarkdownDocument } from "@tanstack/markdown"

/** A page's parsed Markdown: a file of its own, loaded when the page is opened. */
export const loadDocument = createDocuments({
  documents: import.meta.glob<{ default: MarkdownDocument }>(
    "../generated/pages/**/*.json"
  ),
  prefix: "../generated/pages/",
})
