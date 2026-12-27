/**
 * What a component's reference is written as, read: the rows of a props table and the tree of
 * its anatomy. Both come from a directive's attributes, so both are text, and text can be wrong:
 * each reader gives what it could read and, when something was off, a `problem` that says what,
 * for the page to show in place of a hole nobody sees.
 */

/** One prop: its name, its type, its default (empty when it has none) and what it does. */
export type PropRow = {
  name: string
  type: string
  fallback: string
  description: string
}

const text = (value: unknown): string =>
  typeof value === "string" ? value : ""

/**
 * A props table's `rows`: a JSON list of `[name, type, default, description]`, URI-encoded so it
 * can be an attribute. A row may leave its last entries out. No `rows` is no table and no
 * problem; text that is not such a list is a problem, and so is a row with no name.
 */
export function readProps(rows: string | undefined): {
  rows: PropRow[]
  problem?: string
} {
  if (!rows) return { rows: [] }
  let list: unknown
  try {
    list = JSON.parse(decodeURIComponent(rows))
  } catch {
    return { rows: [], problem: "`rows` is not URI-encoded JSON." }
  }
  if (!Array.isArray(list))
    return {
      rows: [],
      problem: "`rows` is not a list of [name, type, default, description].",
    }
  const read: PropRow[] = []
  let unnamed = 0
  for (const row of list as unknown[]) {
    const [name, type, fallback, description] = Array.isArray(row)
      ? (row as unknown[])
      : []
    if (typeof name !== "string" || name === "") unnamed++
    else
      read.push({
        name,
        type: text(type),
        fallback: text(fallback),
        description: text(description),
      })
  }
  return unnamed > 0
    ? {
        rows: read,
        problem: `${unnamed} of the ${list.length} rows in \`rows\` ${unnamed === 1 ? "has" : "have"} no name.`,
      }
    : { rows: read }
}

/**
 * A sentence cut where it has code between backticks, for a frame to set those pieces as code:
 * ``"Sets `open`."`` is "Sets ", then `open` as code, then ".". Empty pieces are left out.
 */
export function codeSpans(sentence: string): { text: string; code: boolean }[] {
  return sentence
    .split("`")
    .map((piece, at) => ({ text: piece, code: at % 2 === 1 }))
    .filter((piece) => piece.text !== "")
}

/** A part of a component: what is true of it, and the parts written inside it. */
export type AnatomyPart = {
  label: string
  /** What is true of the part ("optional", "once for each"), each note on its own. */
  notes: string[]
  /** False for a part that draws no element of its own (a note that starts "no element"). */
  element: boolean
  parts: AnatomyPart[]
}

/**
 * An anatomy's `tree`: `Label|note[child,child]`, a part's notes after a bar and apart by ` · `,
 * the parts written inside it between brackets. No `tree` is no picture and no problem. A
 * bracket that is never closed, or one that closes nothing, is a problem: what was read up to
 * there is still given.
 */
export function readAnatomy(tree: string | undefined): {
  parts: AnatomyPart[]
  problem?: string
} {
  const source = tree ?? ""
  let at = 0
  let unclosed = 0
  const list = (): AnatomyPart[] => {
    const found: AnatomyPart[] = []
    while (at < source.length && source[at] !== "]") {
      let name = ""
      while (at < source.length && !"[],".includes(source[at]!))
        name += source[at++]
      const [label = "", ...said] = name.split("|")
      const notes = said
        .join("|")
        .split(" · ")
        .map((note) => note.trim())
        .filter(Boolean)
      let parts: AnatomyPart[] = []
      if (source[at] === "[") {
        at++
        parts = list()
        if (source[at] === "]") at++
        else unclosed++
      }
      if (label.trim())
        found.push({
          label: label.trim(),
          notes,
          element: !notes.some((note) => note.startsWith("no element")),
          parts,
        })
      if (source[at] === ",") at++
    }
    return found
  }
  const parts = list()
  if (at < source.length)
    return { parts, problem: "A `]` in `tree` closes nothing." }
  if (unclosed > 0)
    return { parts, problem: "A `[` in `tree` is never closed." }
  return { parts }
}

/** An anatomy's `rest`: the parts its picture does not hold, apart by commas. */
export function readRest(rest: string | undefined): string[] {
  return (rest ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
}
