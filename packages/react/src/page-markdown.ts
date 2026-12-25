import { useEffect, useRef, useState } from "react"

import { useDocs } from "./provider.tsx"

/** The address of a page's Markdown twin: `/docs/cli` is `/docs/cli.md`, the docs' own page `/docs/index.md`. */
export function markdownPath(href: string, basePath = "/docs"): string {
  return `${href === basePath ? `${basePath}/index` : href}.md`
}

/**
 * A page as Markdown, for a copy button and its menu: the twin's path and whole address, and
 * `copy`, which fetches the twin and puts it on the clipboard. `copied` is true for a moment
 * afterwards. A twin the site does not answer with is never copied: `copy` rejects.
 */
export function usePageMarkdown(
  href: string,
  /** How long `copied` stays true, in milliseconds. */
  copiedFor = 2000
): {
  path: string
  url: string
  copied: boolean
  copy: () => Promise<void>
} {
  const { site, basePath } = useDocs()
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const path = markdownPath(href, basePath)

  return {
    path,
    url: `${site.url}${path}`,
    copied,
    async copy() {
      const response = await fetch(path)
      if (!response.ok)
        throw new Error(`${path}: ${response.status} ${response.statusText}`)
      await navigator.clipboard.writeText(await response.text())
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), copiedFor)
    },
  }
}
