/**
 * The links of the docs and the blog, checked against what the build wrote. A page that moved or a
 * heading that was renamed breaks the links to it and nothing else says so: the page still builds,
 * and a reader finds out. Nothing is fetched, so another site's address is never judged.
 */
import { readFile, stat } from "node:fs/promises"
import { join } from "node:path"
import type { MarkdownDocument } from "@tanstack/markdown"

import { distance } from "./distance.ts"

/** What a site knows about its addresses and the engine does not. */
export type LinkRules = {
  /**
   * The addresses the site answers beside its pages and posts: `/pricing`, or `/tags/*` for all
   * under one. Once any is named, a link to an address outside the docs and the blog that is not
   * here, nor a file of the site's, is broken too; with none, such a link is not judged.
   */
  addresses?: readonly string[]
  /**
   * The ids a page has that are no heading of its Markdown (the rows of a table a component
   * draws), by the page's address.
   */
  ids?: Readonly<Record<string, readonly string[]>>
}

/** A page or a post as the build parsed it. */
export type LinkedPage = {
  /** Its source, from the app's root. */
  file: string
  href: string
  /** The address a variant's page shares with its siblings. */
  of?: string
  document: MarkdownDocument
}

type Site = {
  root: string
  publicDir: string
  /** Where the docs and the blog answer. */
  base: string
  blog: string
  origin: string
  rules: LinkRules
}

/** What a document links to, and what can be linked to in it. */
type Found = {
  links: Set<string>
  images: Set<string>
  ids: Set<string>
  tabs: Set<string>
}

/** The text of every file the generator writes for language models, which a page may link to. */
const WRITTEN = new Set(["/llms.txt", "/llms-full.txt"])

function read(document: MarkdownDocument, base: string): Found {
  const found: Found = {
    links: new Set(),
    images: new Set(),
    ids: new Set(),
    tabs: new Set(),
  }
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) return value.forEach(walk)
    if (!value || typeof value !== "object") return
    const node = value as Record<string, unknown>
    if (node.type === "link") found.links.add(String(node.href))
    if (node.type === "image") found.images.add(String(node.src))
    // A heading inside a tab or a callout is on the page too, where the document's own list of
    // headings leaves it out.
    if (node.type === "heading" && node.id) found.ids.add(String(node.id))
    if (node.type === "component" || node.type === "inlineComponent") {
      for (const [name, text] of Object.entries(
        node.attributes as Record<string, string>
      ))
        if (name === "href" || text === base || text.startsWith(`${base}/`))
          found.links.add(text)
      const tab = (node.properties as Record<string, string> | undefined)?.[
        "data-tab-slug"
      ]
      if (tab) found.tabs.add(tab)
    }
    for (const child of ["children", "items", "header", "rows"])
      walk(node[child])
  }
  walk(document)
  return found
}

/** The name nearest to a wrong one: the same last part (a page that moved), or a letter or two off. */
function meant(wrong: string, names: Iterable<string>): string {
  const last = (name: string) => name.slice(name.lastIndexOf("/") + 1)
  const near = [...names]
    .map((name) => ({
      name,
      far:
        wrong.includes("/") && last(name) === last(wrong)
          ? 0
          : distance(wrong, name),
    }))
    .sort((one, other) => one.far - other.far)[0]
  return near && near.far <= 2 ? `; did you mean ${near.name}?` : ""
}

const decoded = (text: string) => {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

/** The lines of a source that name a target, its samples left out: a link in one is not a link. */
function linesOf(source: string, target: string): number[] {
  // The whole target, not a part of a longer one.
  const whole = new RegExp(
    `(?<![\\w/#.-])${target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w/#-])`
  )
  return source
    .replace(/^( *)(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\2[ \t]*$/gm, (fence) =>
      fence.replace(/[^\n]/g, "")
    )
    .split("\n")
    .flatMap((line, index) => (whole.test(line) ? [index + 1] : []))
}

/** Every link that goes nowhere, one line each: its file, its lines, and what is wrong. */
export async function brokenLinks(
  pages: readonly LinkedPage[],
  site: Site
): Promise<string[]> {
  const { base, blog, rules } = site
  const found = pages.map((page) => ({ page, ...read(page.document, base) }))
  /** What can be linked to at each address: a shared one has what any of its variants has. */
  const targets = new Map<string, { ids: Set<string>; tabs: Set<string> }>()
  for (const { page, ids, tabs } of found)
    for (const href of page.of === undefined
      ? [page.href]
      : [page.href, page.of]) {
      const target = targets.get(href) ?? { ids: new Set(), tabs: new Set() }
      for (const id of [
        ...ids,
        ...(rules.ids?.[page.href] ?? []),
        ...(rules.ids?.[href] ?? []),
      ])
        target.ids.add(id)
      for (const tab of tabs) target.tabs.add(tab)
      targets.set(href, target)
    }
  const hasPosts = pages.some((page) => page.href.startsWith(`${blog}/`))
  const answers = (path: string) =>
    (rules.addresses ?? []).some((address) =>
      address.endsWith("/*")
        ? path.startsWith(address.slice(0, -1))
        : path === address
    )
  const served = new Map<string, Promise<boolean>>()
  const isFile = (path: string) => {
    const known =
      served.get(path) ??
      stat(join(site.publicDir, path)).then(
        // A folder of twins has the address a page once had.
        (entry) => entry.isFile(),
        () => false
      )
    served.set(path, known)
    return known
  }

  /** What is wrong with a link of a page; undefined when it goes somewhere. */
  async function wrong(
    link: string,
    from: LinkedPage,
    image: boolean
  ): Promise<string | undefined> {
    const own =
      link === site.origin || link.startsWith(`${site.origin}/`)
        ? link.slice(site.origin.length) || "/"
        : link
    if (/^([a-z][a-z\d+.-]*:|\/\/)/i.test(own)) return undefined
    const [address = "", ...rest] = own.split("#")
    const hash = decoded(rest.join("#"))
    const path = decoded(address.split("?")[0]!)
    // A link to a place of its own page may still carry a question: `?tab=vite#install`.
    if (path !== "" && !path.startsWith("/")) {
      const full = decoded(
        new URL(
          path.replace(/\.md$/, ""),
          `http://site${from.of ?? from.href}${/\bindex\.md$/.test(from.file) ? "/" : ""}`
        ).pathname
      )
      return `write it from the site's root, ${targets.has(full) ? `as ${full}${hash && `#${hash}`}` : 'starting with "/"'}`
    }
    const plain = path.replace(/(?<=.)\/$/, "")
    const page =
      path === ""
        ? from.href
        : plain === `${base}/index.md`
          ? base
          : plain.startsWith(`${base}/`)
            ? plain.replace(/\.md$/, "")
            : plain
    const target = targets.get(page)
    if (!target) {
      if (page === "/" || page === blog || WRITTEN.has(page) || answers(page))
        return undefined
      if (await isFile(plain)) return undefined
      const inside =
        page === base ||
        page.startsWith(`${base}/`) ||
        (hasPosts && page.startsWith(`${blog}/`))
      if (inside) return `no such page${meant(page, targets.keys())}`
      if (image) return "no such file in the site's public folder"
      return rules.addresses
        ? `no such address${meant(page, [...targets.keys(), ...rules.addresses.filter((each) => !each.endsWith("/*"))])}`
        : undefined
    }
    // `#` and `#top` are the page's start; `#:~:text=` is the browser's own search.
    if (["", "top"].includes(hash) || hash.startsWith(":~:")) return undefined
    if (target.ids.has(hash)) return undefined
    if (target.tabs.has(hash))
      return `"${hash}" is a tab, which ?tab=${hash} opens`
    return `the page has no heading "${hash}"${meant(hash, target.ids)}`
  }

  const problems = new Map<string, string>()
  const sources = new Map<string, string>()
  for (const { page, links, images } of found)
    for (const link of [...links, ...images]) {
      const problem = await wrong(link, page, !links.has(link))
      if (!problem) continue
      const source =
        sources.get(page.file) ??
        (await readFile(join(site.root, page.file), "utf8"))
      sources.set(page.file, source)
      const lines = linesOf(source, link)
      // Once for a source, whichever of its variants says so.
      problems.set(
        `${page.file} ${link}`,
        `${page.file}${lines.length > 0 ? `:${lines.join(",")}` : ""}: ${link}: ${problem}`
      )
    }
  return [...problems.values()]
}
