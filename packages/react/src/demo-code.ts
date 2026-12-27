/**
 * A demo's code, as a project writes it: read from where the site serves it once the page has
 * hydrated (`demoCode` of the component docs' provider), for one framework and base and, where
 * the demo draws icons, the site's icon library, and coloured in the browser. The site serves
 * one document per demo, a source for each combination; a demo's own parts (the files it
 * imports) are a second document, a list of files for each.
 */
import { useEffect, useState } from "react"

import { useComponentDocs, withShared } from "./components.tsx"
import { useHighlighter } from "./highlighted.ts"

/** A file of a demo: the demo itself has no path, a part has its own. */
export type DemoFile = {
  /** A part's path, as the demo's document names it. */
  path?: string
  /** The path's last part: the file's name. */
  name?: string
  source: string
  /** The language its code is coloured as. */
  lang: string
}

/** One source, or one for each icon library. */
type Source = string | Record<string, string>
type Document = Record<string, Source | Record<string, Source>>

/** A framework's language, by the first half of a combination's id; any other writes TSX. */
const FRAMEWORKS: Record<string, string> = {
  vue: "vue",
  svelte: "svelte",
  angular: "ts",
}

/** The language a demo is written in, for the combination it is shown in (`vue/reka`). */
export function demoLanguage(combination: string | undefined): string {
  return FRAMEWORKS[combination?.split("/")[0] ?? ""] ?? "tsx"
}

/** A file's language, by its extension; a file of any other kind is read as TSX. */
const EXTENSIONS: Record<string, string> = {
  vue: "vue",
  svelte: "svelte",
  ts: "ts",
  css: "css",
  json: "json",
  html: "html",
}

/** The language a file is coloured as, by its name. */
export function fileLanguage(path: string): string {
  return EXTENSIONS[path.split(".").pop()!] ?? "tsx"
}

/**
 * Where a demo's parts are served, from where the demo is: `button-demo.json` has its parts at
 * `button-demo.parts.json`, and an address with no `.json` has `.parts` at its end.
 */
export function partsAddress(address: string): string {
  return address.endsWith(".json")
    ? `${address.slice(0, -".json".length)}.parts.json`
    : `${address}.parts`
}

/** The first lines of a source, for a panel that shows a few until a reader opens it. */
export function firstLines(source: string, count: number): string {
  return source.split("\n").slice(0, count).join("\n")
}

/** A source for the site's icon library; one that has no such library gives its first. */
function pick(entry: Source, iconLibrary: string | undefined): string {
  if (typeof entry === "string") return entry
  return (
    (iconLibrary === undefined ? undefined : entry[iconLibrary]) ??
    Object.values(entry)[0] ??
    ""
  )
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

/**
 * A demo's code for one combination. `status` is `none` where the site serves no demo's code or
 * the embed names no item, `loading` until the site has answered, `failed` when it did not
 * answer with the demo's document, and `ready` after. `files` is then the demo's code as one
 * file, or with `parts` the files it imports; none when the demo has no code in that
 * combination. A combination left out is the site's default, which is what a preview that names
 * none shows. `highlight` gives a code block's markup, plain until the highlighter has loaded.
 */
export function useDemoCode(
  item: string | undefined,
  /** The combination's id (`react/base`). */
  combination?: string,
  options: {
    /** The files the demo imports, in place of the demo itself. */
    parts?: boolean
    /** Where a demo's parts are served, from the demo's own address. Default: `partsAddress`. */
    partsAddress?: (address: string) => string
  } = {}
): {
  status: "none" | "loading" | "ready" | "failed"
  files: readonly DemoFile[]
  highlight: (source: string, lang: string) => string
} {
  const { demoCode, iconLibrary, combinations, defaultCombination } =
    useComponentDocs()
  const { parts = false, partsAddress: partsOf = partsAddress } = options
  const demo = item && demoCode ? demoCode(item) : undefined
  const address = demo === undefined ? undefined : parts ? partsOf(demo) : demo
  const [answer, setAnswer] = useState<{
    address: string
    document: Document | undefined
  }>()
  const highlight = useHighlighter(address !== undefined)

  useEffect(() => {
    if (address === undefined) return
    let live = true
    // An answer for an address the embed has left is not this embed's.
    const settle = (value: unknown) => {
      if (live)
        setAnswer({
          address,
          document: isRecord(value) ? withShared(value as Document) : undefined,
        })
    }
    fetch(address)
      .then((response) => (response.ok ? response.json() : undefined))
      .then(settle, () => settle(undefined))
    return () => {
      live = false
    }
  }, [address])

  if (address === undefined) return { status: "none", files: [], highlight }
  if (answer?.address !== address)
    return { status: "loading", files: [], highlight }
  if (!answer.document) return { status: "failed", files: [], highlight }

  const shown =
    combination ??
    defaultCombination?.(combinations.map((each) => each.id)) ??
    combinations[0]?.id
  const entry = shown === undefined ? undefined : answer.document[shown]
  let files: DemoFile[] = []
  if (parts) {
    if (isRecord(entry))
      files = Object.entries(entry as Record<string, Source>).map(
        ([path, source]) => ({
          path,
          name: path.split("/").pop()!,
          source: pick(source, iconLibrary),
          lang: fileLanguage(path),
        })
      )
  } else if (entry !== undefined) {
    const source = pick(entry as Source, iconLibrary)
    if (source) files = [{ source, lang: demoLanguage(shown) }]
  }
  return { status: "ready", files, highlight }
}
