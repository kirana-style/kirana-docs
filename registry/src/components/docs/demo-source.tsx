/**
 * `<!-- ::demo-source item="form-demo" title="form.tsx" combinations="react/base,react/aria" -->`:
 * a demo's whole code as a block with a title, as a project writes it, for the reader's
 * framework and base (the site's default where the embed names none) and the site's icon
 * library. It is read from where the site serves it (`demoCode` of the component docs'
 * provider) once the page has hydrated, and long code starts folded.
 *
 * With `parts="true"` it is the files the demo imports, a block each under the file's name. A
 * demo with no such file in the reader's combination shows nothing.
 */
import { combinationList, useCombination } from "@kirana-docs/react/components"
import { useDemoCode } from "@kirana-docs/react/demo-code"
import type { Directives } from "@kirana-docs/react/document"
import type { Sx } from "@kirana-style/core"

import { CodeBlock } from "./code-block"
import { demoSource } from "./demo-source.styles"

/** The block's words, for a site in another language. */
const WORDS = {
  loading: (item: string) => `Loading the code of ${item}`,
  failed: (item: string) => `The code of ${item} could not be read.`,
  missing: (item: string | undefined) =>
    item ? `No code for ${item}.` : "No code: the embed names no item.",
}
type Words = Partial<typeof WORDS>

export function DemoSource({
  item,
  title,
  combinations,
  parts,
  partsAddress,
  words,
  sx,
}: {
  /** The demo's name, as the site serves its code. */
  item?: string
  /** The block's title: the file a guide is building, say. */
  title?: string
  /** The combinations the demo has, by id and comma-separated. */
  combinations?: string
  /** `true`: the files the demo imports, in place of the demo. */
  parts?: string
  /** Where a demo's parts are served, from the demo's own address, when not beside it. */
  partsAddress?: (address: string) => string
  /** The block's words, each in place of the default's. */
  words?: Words
  sx?: Sx
}) {
  const said = { ...WORDS, ...words }
  const only = combinationList(combinations)
  const { current } = useCombination(only)
  const ownParts = parts === "true"
  const { status, files, highlight } = useDemoCode(
    item,
    // The site's default where the embed names none, as a preview that names none shows.
    only ? current?.id : undefined,
    { parts: ownParts, ...(partsAddress ? { partsAddress } : {}) }
  )
  if (!item || status === "none")
    return <p sx={[demoSource.said, sx]}>{said.missing(item)}</p>
  if (status === "loading")
    return (
      <p role="status" sx={[demoSource.said, sx]}>
        {said.loading(item)}
      </p>
    )
  if (status === "failed")
    return <p sx={[demoSource.said, sx]}>{said.failed(item)}</p>
  // A demo with no part of its own in this combination has nothing to show; one with no code
  // in it says so.
  if (files.length === 0)
    return ownParts ? null : (
      <p sx={[demoSource.said, sx]}>{said.missing(item)}</p>
    )
  return (
    <>
      {files.map((file) => (
        <CodeBlock
          key={file.path ?? ""}
          html={highlight(file.source, file.lang)}
          source={file.source}
          lang={file.lang}
          {...(file.name ? { file: file.name } : {})}
          {...(title && !file.name ? { title } : {})}
          collapsible
          {...(sx ? { sx } : {})}
        />
      ))}
    </>
  )
}

/** The block's directive, for `DocsDocument` beside the prose's. */
export const demoSourceDirectives: Directives = { "demo-source": DemoSource }
