/**
 * A page's frontmatter: YAML between its two `---` lines, read against the fields its collection
 * has. A mistake fails the build with the file, the line and what to write instead, so a typo
 * never becomes a page with no title, or a page out of its order.
 */
import type { StandardSchemaV1 } from "@standard-schema/spec"
import { LineCounter, isMap, isScalar, isSeq, parseDocument } from "yaml"
import type { Scalar, YAMLError } from "yaml"

/** One field a collection's pages may set. */
export type Field =
  | {
      readonly type: "text"
      readonly required?: true
      /** The only values it takes. */
      readonly oneOf?: readonly string[]
    }
  | { readonly type: "number" }
  | { readonly type: "boolean" }
  /** A list of text. */
  | { readonly type: "list" }

export type Fields = Readonly<Record<string, Field>>

type ValueOf<F extends Field> = F extends { type: "text" }
  ? string
  : F extends { type: "number" }
    ? number
    : F extends { type: "boolean" }
      ? boolean
      : string[]

/** A collection's fields as a page gave them: a required one always, another when it is set. */
export type Values<F extends Fields> = {
  [K in keyof F as F[K] extends { required: true } ? K : never]: ValueOf<F[K]>
} & {
  [K in keyof F as F[K] extends { required: true } ? never : K]?: ValueOf<F[K]>
}

/** What a docs page may set. */
export const DOCS_FIELDS = {
  title: { type: "text", required: true },
  description: { type: "text", required: true },
  section: { type: "text", required: true },
  /** A group of the section. */
  parent: { type: "text" },
  order: { type: "number" },
  status: { type: "text", oneOf: ["planned", "partial"] },
  /** A badge in the sidebar; free text. */
  kind: { type: "text" },
  new: { type: "boolean" },
  /** What search finds the page by, beside its text. */
  keywords: { type: "list" },
  /** The variants the page is published in (`variants.ts`). */
  variants: { type: "list" },
} as const satisfies Fields

/** What a blog post may set. */
export const BLOG_FIELDS = {
  title: { type: "text", required: true },
  summary: { type: "text", required: true },
  date: { type: "text", required: true },
  author: { type: "text", required: true },
  tags: { type: "list" },
  /** An image's URL, with `coverAlt` saying what it shows. */
  cover: { type: "text" },
  coverAlt: { type: "text" },
} as const satisfies Fields

/** The keys a page set that its collection has no field for, each with the line it is on. */
export type Own = {
  readonly values: Readonly<Record<string, unknown>>
  readonly lines: Readonly<Record<string, number>>
}

/** A file's first line of frontmatter: the one after its opening `---`. */
const FIRST_LINE = 2

/** As YAML writes a value that needs quotes. */
const quoted = (value: string) => JSON.stringify(value)

/** A YAML mistake, said as what to write instead where the mistake is a common one. */
function explain(error: YAMLError, line: string): string {
  const entry = /^(\s*[\w-]+):\s+(.*)$/.exec(line)
  if (error.code === "BLOCK_AS_IMPLICIT_KEY" && entry)
    return `a value with ": " in it is written in quotes: ${entry[1]}: ${quoted(entry[2]!)}`
  if (error.code === "BAD_SCALAR_START") {
    const start = /reserved character (\S)/.exec(error.message)?.[1] ?? ""
    return `a value that starts with ${start} is written in quotes, as ${quoted(`${start}…`)}`
  }
  if (error.code === "DUPLICATE_KEY" && entry)
    return `${entry[1]!.trim()} is set twice`
  // The parser's own words, without the excerpt it adds below them.
  return error.message
    .split("\n")[0]!
    .replace(/ at line \d+, column \d+:?$/, "")
}

/** A scalar as text: what was written, so `1` and `null` in a list of words stay words. */
const textOf = (node: Scalar) =>
  typeof node.value === "string" ? node.value : (node.source ?? "")

/** What a value is, for a message: `text`, `a number`, `a list`. */
function kindOf(node: unknown): string {
  if (isSeq(node)) return "a list"
  if (isMap(node)) return "a group of keys"
  const value = (node as Scalar).value
  return typeof value === "string"
    ? "text"
    : typeof value === "number"
      ? "a number"
      : typeof value === "boolean"
        ? "true or false"
        : "empty"
}

/** How far two names are apart, in letters added, dropped or changed. */
function distance(one: string, other: string): number {
  const row = Array.from({ length: other.length + 1 }, (_, index) => index)
  for (let i = 1; i <= one.length; i++) {
    let previous = row[0]!
    row[0] = i
    for (let j = 1; j <= other.length; j++) {
      const current = row[j]!
      row[j] = Math.min(
        row[j]! + 1,
        row[j - 1]! + 1,
        previous + (one[i - 1] === other[j - 1] ? 0 : 1)
      )
      previous = current
    }
  }
  return row[other.length]!
}

/**
 * Reads a file's frontmatter against a collection's fields. `partial` leaves out the check for the
 * fields a page must have, for a reader that wants one field of a file that may have none.
 */
export function readFrontmatter<const F extends Fields>(
  text: string,
  where: string,
  fields: F,
  options: { partial?: boolean } = {}
): { values: Values<F>; own: Own } {
  const counter = new LineCounter()
  const document = parseDocument(text, { lineCounter: counter })
  const lineOf = (offset: number) =>
    counter.linePos(offset).line + FIRST_LINE - 1
  const at = (offset: number) => `${where}:${lineOf(offset)}`

  const [error] = document.errors
  if (error) {
    const line = text.split("\n")[counter.linePos(error.pos[0]).line - 1] ?? ""
    throw new Error(`${at(error.pos[0])}: ${explain(error, line)}`)
  }
  const root = document.contents
  if (root !== null && !isMap(root))
    throw new Error(`${where}: frontmatter is \`key: value\` lines`)

  const values: Record<string, string | number | boolean | string[]> = {}
  const own = {
    values: {} as Record<string, unknown>,
    lines: {} as Record<string, number>,
  }
  for (const pair of root?.items ?? []) {
    const key = String((pair.key as Scalar).value)
    const here = at((pair.key as Scalar).range![0])
    const node = pair.value
    const field = fields[key]
    if (!field) {
      own.values[key] = isScalar(node) ? node.value : (node?.toJSON() ?? null)
      own.lines[key] = lineOf((pair.key as Scalar).range![0])
      continue
    }
    // `key:` with nothing after it sets nothing, and an empty list is a list.
    const empty = node === null || (isScalar(node) && node.value === null)
    if (field.type === "list") {
      if (empty) values[key] = []
      else if (isSeq(node) && node.items.every((item) => isScalar(item)))
        values[key] = node.items.map((item) => textOf(item as Scalar))
      else
        throw new Error(
          `${here}: ${key} is ${kindOf(node)}; it takes a list of words, as in ${key}: [one, two]`
        )
      continue
    }
    if (empty) continue
    if (!isScalar(node))
      throw new Error(
        `${here}: ${key} is ${kindOf(node)}; it takes ${field.type === "text" ? "text" : field.type === "number" ? "a number" : "true or false"}`
      )
    if (field.type === "text") {
      const value = textOf(node)
      if (field.oneOf && !field.oneOf.includes(value))
        throw new Error(
          `${here}: ${key} is ${quoted(value)}; it is one of ${field.oneOf.join(", ")}`
        )
      values[key] = value
    } else if (field.type === "number") {
      if (typeof node.value !== "number")
        throw new Error(
          `${here}: ${key} is ${quoted(textOf(node))}, which is ${kindOf(node)}; it takes a number, as in ${key}: 3`
        )
      values[key] = node.value
    } else {
      if (typeof node.value !== "boolean")
        throw new Error(
          `${here}: ${key} is ${quoted(textOf(node))}; it takes true or false`
        )
      values[key] = node.value
    }
  }

  if (!options.partial)
    for (const [key, field] of Object.entries(fields))
      if (field.type === "text" && field.required && !values[key])
        throw new Error(
          `${where}: frontmatter needs ${/^[aeiou]/.test(key) ? "an" : "a"} ${key}`
        )

  return { values: values as Values<F>, own }
}

/**
 * The keys a collection has no field for: checked by the site's own schema where it has one, whose
 * result is the page's `data`; refused otherwise, each with the field it may have meant.
 */
export async function ownData(
  own: Own,
  fields: Fields,
  schema: StandardSchemaV1 | undefined,
  where: string,
  /** How the configuration names this collection's schema: `frontmatter.docs`. */
  setting: string
): Promise<Readonly<Record<string, unknown>> | undefined> {
  const keys = Object.keys(own.values)
  if (!schema) {
    if (keys.length === 0) return undefined
    throw new Error(
      keys
        .map((key) => {
          const near = Object.keys(fields)
            .map((name) => ({ name, far: distance(key, name) }))
            .sort((a, b) => a.far - b.far)[0]!
          const meant = near.far <= 2 ? `; did you mean ${near.name}?` : ""
          return `${where}:${own.lines[key]}: unknown key ${quoted(key)}${meant}`
        })
        .concat(
          `A field of the site's own is declared in the configuration's ${setting}.`
        )
        .join("\n")
    )
  }
  const result = await schema["~standard"].validate(own.values)
  if (result.issues)
    throw new Error(
      result.issues
        .map((issue) => {
          const path = (issue.path ?? [])
            .map((part) => String(typeof part === "object" ? part.key : part))
            .join(".")
          const line = own.lines[path.split(".")[0]!]
          return `${where}${line ? `:${line}` : ""}: ${path ? `${path}: ` : ""}${issue.message}`
        })
        .join("\n")
    )
  const data = result.value as Record<string, unknown> | undefined
  return data && Object.keys(data).length > 0 ? data : undefined
}
