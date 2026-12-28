/**
 * The lines a code block says it adds and removes, written in its fence's meta beside `file="…"`:
 * `add={3-4} remove={2}`, the numbers being the block's own lines from 1. Read by the page's markup
 * (`markdown.ts`) and by the twin a language model reads (`generate.ts`), so both mean the same.
 */

/** What a fence's meta says: the marked lines in order, and the meta without the marks. */
export type LineMarks = {
  added: number[]
  removed: number[]
  rest: string
}

/** A quoted value is kept whole: `title="add={1}"` is a title. */
const MARKS =
  /"[^"]*"|'[^']*'|(?:^|(?<=\s))(add|remove)(?=\s*[={])(?:=\{([^{}]*)\}(?:\s+|$))?/g

/** The lines a list names (`1,3-5`), each no further than `count`. Throws on what is no list. */
function linesOf(list: string, count: number): number[] {
  return list.split(",").flatMap((part) => {
    const range = /^\s*(\d+)(?:-(\d+))?\s*$/.exec(part)
    const first = Number(range?.[1])
    const last = Number(range?.[2] ?? range?.[1])
    if (!range || first < 1 || last < first)
      throw new Error(
        "the lines are numbers and ranges from 1, as in add={1,3-5}"
      )
    if (last > count)
      throw new Error(
        `there is no line ${last}: the block has ${count} line${count === 1 ? "" : "s"}`
      )
    return Array.from({ length: last - first + 1 }, (_, index) => first + index)
  })
}

/**
 * The marks in a fence's meta, or undefined where it has none. A mark that cannot be drawn as it is
 * written throws, with what to write: ignored, it would leave a page saying something else.
 */
export function lineMarks(
  lang: string,
  meta: string,
  source: string
): LineMarks | undefined {
  // With no language before it, a fence's first word is taken for one.
  if (/^(add|remove)$/.test(lang) && meta.startsWith("="))
    throw new Error(
      `\`\`\`${lang}${meta}: a block's language comes before its marks, as in tsx ${lang}${meta}`
    )
  // A newline at the block's end closes its last line and starts none.
  const count = source.replace(/\n$/, "").split("\n").length
  const lines = { add: new Set<number>(), remove: new Set<number>() }
  let found = false
  try {
    const rest = meta.replace(
      MARKS,
      (written: string, name?: "add" | "remove", list?: string) => {
        if (!name) return written
        found = true
        for (const line of linesOf(list ?? "", count)) lines[name].add(line)
        return ""
      }
    )
    if (!found) return undefined
    for (const line of lines.add)
      if (lines.remove.has(line))
        throw new Error(`line ${line} is both added and removed`)
    const sorted = (set: Set<number>) => [...set].sort((a, b) => a - b)
    return {
      added: sorted(lines.add),
      removed: sorted(lines.remove),
      rest: rest.trim(),
    }
  } catch (error) {
    throw new Error(`\`\`\`${lang} ${meta}: ${(error as Error).message}`)
  }
}
