import { useCallback } from "react"

import { useOutcome } from "./outcome.ts"

/**
 * A copy button's state: `copy(text)` puts the text on the clipboard and resolves to whether it
 * did. A clipboard that refuses is said by `failed`, not thrown. `copied` or `failed` is true
 * for a moment afterwards.
 */
export function useCopy(
  /** How long `copied` or `failed` stays true, in milliseconds. */
  copiedFor = 1500
): {
  copied: boolean
  failed: boolean
  copy: (text: string) => Promise<boolean>
} {
  const { copied, failed, show } = useOutcome(copiedFor)
  const copy = useCallback(
    async (text: string) => {
      let done = false
      try {
        await navigator.clipboard.writeText(text)
        done = true
      } catch {
        // The clipboard refused: said by `failed`.
      }
      show(done)
      return done
    },
    [show]
  )
  return { copied, failed, copy }
}

/** The languages of a session, where a command is a line that starts with `$ `. */
const SESSION = new Set(["console", "terminal"])

/**
 * What a reader takes from a terminal block: its commands, without the prompts and without what
 * they printed. A session (`console`, `terminal`) gives its `$ ` lines; any other block is all
 * commands and is given whole.
 */
export function commandsOf(source: string, lang: string): string {
  const text = source.trimEnd()
  if (!SESSION.has(lang)) return text
  return text
    .split("\n")
    .filter((line) => line.startsWith("$ "))
    .map((line) => line.slice(2))
    .join("\n")
}

/** How many lines a block of code has; the empty lines at its end are not counted. */
export function lineCount(source: string): number {
  return source.trimEnd().split("\n").length
}

/** The longest line among several blocks of code, in characters. */
export function longestLine(...sources: string[]): number {
  return Math.max(
    0,
    ...sources.flatMap((source) =>
      source.split("\n").map((line) => line.length)
    )
  )
}
