/**
 * The day each docs source last changed, as git knows it, and the module that carries the days to
 * the site (`updated.gen.ts`).
 */
import { spawn } from "node:child_process"
import { once } from "node:events"

import type { PageMeta } from "./types.ts"

/** What git answers: a day per file, or why it has none to give. */
export type Days =
  | { readonly days: ReadonlyMap<string, string> }
  | { readonly unknown: string }

/**
 * What a git hook sets for the commands it runs. They would make git read `folder` as the top of
 * the repository, where no name matches, so git finds the repository by the folder alone.
 */
const HOOK = ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE"]

/** Before a commit's date in the log, where no status and no path of a file can be. */
const COMMIT = "\u0001"

/**
 * Starts git in a folder and hands on what it prints, until it ends or `read` returns true: git
 * is then stopped, having said enough. Whether it did what it was asked.
 */
async function git(
  folder: string,
  args: readonly string[],
  read: (text: string) => boolean
): Promise<"done" | "failed" | "missing"> {
  const env = { ...process.env }
  for (const name of HOOK) delete env[name]
  const child = spawn("git", args, {
    cwd: folder,
    env,
    stdio: ["ignore", "pipe", "ignore"],
  })
  let enough = false
  child.stdout.setEncoding("utf8")
  child.stdout.on("data", (text: string) => {
    if (enough) return
    enough = read(text)
    if (enough) child.kill()
  })
  try {
    const [code] = (await once(child, "close")) as [number | null]
    return enough || code === 0 ? "done" : "failed"
  } catch {
    // The one error a start gives here: the folder is there, so it is git that is not.
    return "missing"
  }
}

/**
 * The day each of `files` last changed, `YYYY-MM-DD`, by its path from `folder` with `/` between
 * its parts. Git is asked once for all of them: its log from the newest commit back, read until
 * every file has a day. A file git does not hold, or not any more, has none.
 *
 * The day is the committer's: when the change came into this history, which is also the order the
 * log is in. An author's date stays with a commit as it is rebased, so it can be weeks before a
 * reader could see the change. It is taken in UTC, so every machine writes the same one.
 */
export async function lastChanged(
  folder: string,
  files: readonly string[]
): Promise<Days> {
  // A shallow clone ends at a commit that seems to have written every file.
  let shallow = ""
  const repository = await git(
    folder,
    ["rev-parse", "--is-shallow-repository"],
    (text) => {
      shallow += text
      return false
    }
  )
  if (repository === "missing") return { unknown: "git is not installed" }
  if (repository === "failed")
    return { unknown: "git finds no repository around the content" }
  if (shallow.trim() !== "false")
    return { unknown: "a shallow clone has no dates for them" }
  // Before a repository's first commit nothing has a day, and that is no failure.
  if (
    (await git(
      folder,
      ["rev-parse", "-q", "--verify", "HEAD"],
      () => false
    )) !== "done"
  )
    return { days: new Map() }

  const wanted = new Set(files)
  const days = new Map<string, string>()
  let rest = ""
  let day = ""
  let status = ""
  const log = await git(
    folder,
    [
      // A person's own settings that would change what is printed: the first commit's files left
      // out, a signature's lines put in.
      "-c",
      "log.showRoot=true",
      "-c",
      "log.showSignature=false",
      "log",
      `--format=${COMMIT}%ct`,
      // The status beside each name: a file that was deleted, and is there again without being
      // committed, has no day.
      "--name-status",
      "--no-renames",
      // Names as they are, not quoted, and from `folder` rather than the repository's top.
      "-z",
      "--relative",
      "--",
      ".",
    ],
    (text) => {
      const parts = (rest + text).split("\0")
      rest = parts.pop()!
      for (const part of parts) {
        if (status) {
          if (wanted.delete(part) && status !== "D") days.set(part, day)
          status = ""
        } else if (part.startsWith(COMMIT))
          day = new Date(Number(part.slice(1)) * 1000)
            .toISOString()
            .slice(0, 10)
        else status = part.trim()
      }
      return wanted.size === 0
    }
  )
  return log === "done" ? { days } : { unknown: "git could not read its log" }
}

/**
 * The days as the site reads them (`updatedDay` in `pages.ts`): by a page's address, and a source
 * published per variant once, by the address its variants share, where all of them have one day.
 */
export function byAddress(
  pages: readonly PageMeta[],
  dayOf: (page: PageMeta) => string | undefined
): Record<string, string> {
  const shared = new Map<string, Set<string | undefined>>()
  for (const page of pages) {
    if (!page.variant) continue
    const days = shared.get(page.variant.of) ?? new Set()
    shared.set(page.variant.of, days.add(dayOf(page)))
  }
  const out: Record<string, string> = {}
  for (const page of pages) {
    const day = dayOf(page)
    const of = page.variant?.of
    if (day) out[of && shared.get(of)!.size === 1 ? of : page.href] = day
  }
  return out
}

/**
 * The days an earlier run wrote. Read entry by entry, not as JSON, so a module a formatter has
 * been over is still read.
 */
export function readDays(module: string): Record<string, string> {
  return Object.fromEntries(
    [...module.matchAll(/"([^"\n]+)":\s*"(\d{4}-\d{2}-\d{2})"/g)].map(
      ([, address, day]) => [address!, day!]
    )
  )
}

export function updatedModule(
  days: Readonly<Record<string, string>>,
  generatedBy: string
): string {
  return `// @generated by ${generatedBy}. Do not edit.

/**
 * The day each page last changed, in UTC, by its address; the pages of a source published per
 * variant at the address they share, where they have one day (\`updatedDay\`,
 * \`@kirana-docs/core/pages\`). Apart from the manifest: a day is only known once a change is
 * committed, so no check compares it.
 */
export const UPDATED: Readonly<Record<string, string>> = ${JSON.stringify(days, null, 2)}
`
}
