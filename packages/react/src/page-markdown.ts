import { useOutcome } from "./outcome.ts"
import { useDocs } from "./provider.tsx"

/** The address of a page's Markdown twin: `/docs/cli` is `/docs/cli.md`, the docs' own page `/docs/index.md`. */
export function markdownPath(href: string, basePath = "/docs"): string {
  return `${href === basePath ? `${basePath}/index` : href}.md`
}

/**
 * A page as Markdown, for a copy button and its menu: the twin's path and whole address, and
 * `copy`, which fetches the twin and puts it on the clipboard. It resolves to whether it did:
 * an answer that is not the twin is never copied, and a network or a clipboard that refuses is
 * not an error to catch. `copied` or `failed` is true for a moment afterwards.
 */
export function usePageMarkdown(
  href: string,
  /** How long `copied` or `failed` stays true, in milliseconds. */
  copiedFor = 2000
): {
  path: string
  url: string
  copied: boolean
  failed: boolean
  copy: () => Promise<boolean>
} {
  const { site, basePath } = useDocs()
  const { copied, failed, show } = useOutcome(copiedFor)
  const path = markdownPath(href, basePath)

  return {
    path,
    url: `${site.url}${path}`,
    copied,
    failed,
    async copy() {
      let done = false
      try {
        const response = await fetch(path)
        if (response.ok) {
          await navigator.clipboard.writeText(await response.text())
          done = true
        }
      } catch {
        // The network or the clipboard refused: said by `failed`.
      }
      show(done)
      return done
    },
  }
}
