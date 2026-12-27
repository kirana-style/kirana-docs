/**
 * `<!-- ::figure light="/images/x.png" dark="/images/x-dark.png" alt="…" caption="…" -->`: a
 * picture as wide as the text, its light or its dark file by the site's colour mode, with a
 * caption under it, where a borrowed picture says whose it is. `width` and `height` are the
 * file's own, so the page keeps the picture's room while it loads.
 */
import type { Directives } from "@kirana-docs/react/document"
import type { Sx } from "@kirana-style/core"

import { figure } from "./figure.styles"

export function MarkdownFigure({
  light,
  dark,
  alt = "",
  caption,
  width,
  height,
  sx,
}: {
  /** The picture's address, by day; the only one where no `dark` is given. */
  light?: string
  dark?: string
  alt?: string
  caption?: string
  width?: string
  height?: string
  sx?: Sx
}) {
  if (!light) return null
  // The file that is not shown is not fetched: a browser loads a lazy picture once it is drawn.
  const file = {
    alt,
    width,
    height,
    loading: "lazy",
    decoding: "async",
  } as const
  return (
    <figure sx={[figure.root, sx]}>
      <img
        {...file}
        src={light}
        sx={[figure.image, dark ? figure.light : null]}
      />
      {dark ? (
        <img {...file} src={dark} sx={[figure.image, figure.dark]} />
      ) : null}
      {caption ? <figcaption sx={figure.caption}>{caption}</figcaption> : null}
    </figure>
  )
}

/** The figure's directive, for `DocsDocument` beside the prose's. */
export const figureDirectives: Directives = { figure: MarkdownFigure }
