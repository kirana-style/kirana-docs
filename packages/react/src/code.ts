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

/**
 * What a reader takes from a block that shows a change: the code as it is after it, without the
 * lines it removes. `removed` is the engine's, the lines' numbers from 1 (`2,5`), or a list of
 * them; a block with none is given whole.
 */
export function withoutRemoved(
  source: string,
  removed?: string | readonly number[]
): string {
  if (removed === undefined) return source
  const gone = new Set(
    typeof removed === "string" ? removed.split(",").map(Number) : removed
  )
  return source
    .split("\n")
    .filter((_, index) => !gone.has(index + 1))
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

/**
 * Highlighted markup cut into its lines, each one whole: a token that runs on (a comment over two
 * lines) is closed at a line's end and opened again at the start of the next. Cut at the newline
 * alone, a line would hold an unclosed `<span>` that a browser closes its own way, and the page
 * would hydrate differently from what the server wrote.
 */
export function markupLines(html: string): string[] {
  const lines: string[] = []
  const open: string[] = []
  let line = ""
  for (const part of html.split(/(<\/?span[^>]*>|\n)/)) {
    if (part === "\n") {
      lines.push(line + "</span>".repeat(open.length))
      line = open.join("")
    } else {
      if (part.startsWith("<span")) open.push(part)
      else if (part === "</span>") open.pop()
      line += part
    }
  }
  lines.push(line)
  return lines
}

/** What an editor writes after a line: the line's index, from 0, and what it says. */
export type CodeHint = { line: number; text: string }

const isHint = (entry: unknown): entry is CodeHint =>
  typeof entry === "object" &&
  entry !== null &&
  Number.isInteger((entry as CodeHint).line) &&
  typeof (entry as CodeHint).text === "string"

/**
 * A block's hints by line: one entry for each of its `lines`, the hint's text or undefined. The
 * hints are the engine's, a list or that list as JSON (a Markdown node's property is text). What
 * is not a list of hints gives none; a hint for a line the block does not have, and one that says
 * nothing, are left out; several for one line are joined in their order.
 */
export function hintsByLine(
  hints: string | readonly CodeHint[] | undefined,
  lines: number
): (string | undefined)[] {
  const byLine = Array.from<string | undefined>({ length: lines })
  let list: unknown = hints
  if (typeof hints === "string") {
    try {
      list = JSON.parse(hints)
    } catch {
      // Not JSON: the block is drawn with no hint.
      list = undefined
    }
  }
  if (!Array.isArray(list)) return byLine
  for (const entry of list as unknown[]) {
    if (!isHint(entry) || entry.line < 0 || entry.line >= lines) continue
    const text = entry.text.trim()
    if (!text) continue
    const before = byLine[entry.line]
    byLine[entry.line] = before === undefined ? text : `${before} · ${text}`
  }
  return byLine
}
