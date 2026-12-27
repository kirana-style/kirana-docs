import { useEffect, useState } from "react"

type Highlight = (source: string, lang: string) => string

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
}

/** Code as markup with nothing coloured: what is shown until the highlighter is there. */
export function plainMarkup(source: string): string {
  return source.replace(/[&<>"]/g, (character) => ESCAPES[character]!)
}

let loading: Promise<Highlight> | undefined

/** The engine's own highlighter, asked for once, by the first code that is shown. */
function load(): Promise<Highlight> {
  loading ??= import("@kirana-docs/core/highlight").then(
    ({ highlightSource }) =>
      (source, lang) =>
        highlightSource(source, lang)
  )
  return loading
}

/**
 * Colours code in the browser, for code read after the site was built (a demo's, a registry
 * item's): the function it returns gives markup for a code block, plain until the highlighter
 * has loaded and coloured after, as the engine colours a page's own. The highlighter is loaded
 * only once something is `wanted`, so a page that shows no such code never pays for it.
 */
export function useHighlighter(wanted = true): Highlight {
  const [highlight, setHighlight] = useState<Highlight>()
  useEffect(() => {
    if (!wanted) return
    // A function is set as the state itself, not called as an update. On a block that is gone
    // by then, React sets nothing.
    void load().then((loaded) => setHighlight(() => loaded))
  }, [wanted])
  return highlight ?? plainMarkup
}
