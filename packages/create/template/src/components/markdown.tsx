/**
 * How a page's Markdown is drawn. Each part is a component in `components/docs`, yours to edit.
 * A part of your own is registered in `directives`: `note: Note` is what `<!-- ::note -->` draws.
 */
import type { ComponentProps } from "react"
import { DocsDocument } from "@kirana-docs/react/document"
import type { Directives } from "@kirana-docs/react/document"

import { cardsDirectives } from "./docs/cards"
import { codeComponents } from "./docs/code-block"
import { detailsDirectives } from "./docs/details"
import { fileTreeDirectives } from "./docs/file-tree"
import { imageZoomComponents } from "./docs/image-zoom"
import { installDirectives } from "./docs/install-tabs"
import { tabsComponents, tabsDirectives } from "./docs/markdown-tabs"
import { proseComponents, proseDirectives } from "./docs/prose"
import { sectionCardsDirectives } from "./docs/section-cards"

const components = {
  ...proseComponents,
  ...codeComponents,
  ...tabsComponents,
  ...imageZoomComponents,
}

const directives: Directives = {
  ...proseDirectives,
  ...tabsDirectives,
  ...installDirectives,
  ...sectionCardsDirectives,
  ...cardsDirectives,
  ...detailsDirectives,
  ...fileTreeDirectives,
}

export function Markdown(
  props: Pick<ComponentProps<typeof DocsDocument>, "document" | "page">
) {
  return (
    <DocsDocument {...props} components={components} directives={directives} />
  )
}
