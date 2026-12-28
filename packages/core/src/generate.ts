/**
 * The content engine: parses a docs tree once and writes the page documents
 * (`pages/**.json`), the manifest (`content.gen.ts`), the search records
 * (`search.gen.ts`), each variant source's variants (`links.gen.ts`) and
 * `highlight.css` into `generatedDir`, and `llms.txt`, `llms-full.txt` and the
 * `docs/*.md` twins into `publicDir`. `check: true` writes nothing and fails
 * when a committed file is stale. With `lastModified`, the day each page last
 * changed (`updated.gen.ts`), which a check does not compare.
 */
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises"
import { dirname, join, relative, sep } from "node:path"
import type { StandardSchemaV1 } from "@standard-schema/spec"
import { parseMarkdown } from "@tanstack/markdown/parser"
import type { MarkdownDocument } from "@tanstack/markdown"

import {
  BLOG_FIELDS,
  DOCS_FIELDS,
  ownData,
  readFrontmatter,
} from "./frontmatter.ts"
import { highlightCss } from "./highlight-css.ts"
import type { HighlightOptions } from "./highlight.ts"
import { lineMarks } from "./line-marks.ts"
import { createExtensions } from "./markdown.ts"
import { brokenLinks } from "./links.ts"
import type { LinkRules, LinkedPage } from "./links.ts"
import { PACKAGE_MANAGERS, installLines } from "./package-managers.ts"
import { byAddress, lastChanged, readDays, updatedModule } from "./updated.ts"
import { narrow, variantHref } from "./variants.ts"
import type { Variant } from "./variants.ts"
import type {
  BlogMeta,
  NavItem,
  NavNode,
  PageHeading,
  PageMeta,
  PageVariant,
  SearchRecord,
} from "./types.ts"

export type DocsConfig = {
  /** The app's root: every path in the output is relative to it. */
  root: string
  /** Holds `docs/` (with `sections.json`) and optionally `blog/`. Default `<root>/content`. */
  contentDir?: string
  /** Where the manifest, page documents and highlight CSS go. Default `<root>/src/generated`. */
  generatedDir?: string
  /** Where `llms.txt` and the markdown twins go. Default `<root>/public`. */
  publicDir?: string
  /** The module the generated manifest imports its types from. */
  typesImport: string
  /** Named in the manifest's `@generated` line. */
  generatedBy: string
  /** The command that regenerates, named when `check` finds stale files. */
  regenerateCommand: string
  site: {
    /** Canonical origin, e.g. `https://example.com`. */
    url: string
    /** The `llms.txt` preamble: its `# title` line and the lines under it. */
    llms: readonly string[]
    /** The `# title` of `llms-full.txt`. */
    fullTitle: string
  }
  /**
   * The URL the docs answer under: `/docs/cli` is `<contentDir>/docs/cli.md`. Default `/docs`.
   * A path of its own, so not `/`.
   */
  basePath?: string
  /** The URL the blog answers under. Default `/blog`. */
  blogPath?: string
  /**
   * The site's own commands and their flags (`highlight.ts`), so inline code that names one reads
   * as a command line.
   */
  highlight?: HighlightOptions
  /**
   * The chat runtimes a reader chooses between, where the site documents the same code on several
   * (`<!-- ::start:runtime <id> -->` blocks): each one's id, and its name as a twin heads its
   * block. A block for a runtime not listed here fails the build.
   */
  runtimes?: readonly Runtime[]
  /**
   * A site's own frontmatter fields, beside the engine's (`frontmatter.ts`): for each collection,
   * a schema of any library that follows Standard Schema (Zod, Valibot, ArkType). It is given the
   * keys the engine has no field for, and what it returns is the page's `data` in the manifest.
   * Without one, such a key fails the build, so a misspelt `order` is never ignored.
   */
  frontmatter?: {
    docs?: StandardSchemaV1
    blog?: StandardSchemaV1
  }
  /**
   * Writes the day each docs page last changed, as git has it, to `updated.gen.ts` in
   * `generatedDir`. Default false. Git knows a day only once the change is committed, so `check`
   * never compares the days, only that the file is there; and where git cannot tell (a shallow
   * clone, no repository, no git) the days already in the file stay.
   */
  lastModified?: boolean
  /** Verify instead of write. */
  check?: boolean
  /**
   * A link, an image or a directive's `href` that goes nowhere fails the build: a page or a post
   * that does not exist, a heading its page does not have, a file the site does not serve. This
   * says what the engine cannot see of the site; `false` turns the check off.
   */
  links?: LinkRules | false
  /**
   * Plain markdown for the app's comment components, in the twins language
   * models read: `<!-- ::name … -->` becomes what the function returns. The
   * built-in `install` already has one.
   */
  plain?: Record<string, (attributes: Record<string, string>) => string>
  /**
   * Values prose may name as `{{fact:name}}`, such as a count or a list, so a page states what the
   * source of truth says instead of a copy of it. An unknown name fails the build.
   */
  facts?: Readonly<Record<string, string>>
  /**
   * The variants a page may be published in (`variants.ts`), the first the default. A page whose
   * frontmatter lists `variants` becomes one page per variant at `<folder>/<variant>/<name>`.
   */
  variants?: readonly Variant[]
  /**
   * Checks a page's variants against the source of truth (the registry's markup): a message when
   * they disagree, which fails the build.
   */
  checkVariants?: (
    href: string,
    variants: readonly string[]
  ) => string | undefined
  /**
   * A variant's page once it is narrowed (`narrow`), changed for that variant: its shared samples in
   * its own language. Throws to fail the build, saying what a writer should do.
   */
  rewrite?: (page: string, variant: string, href: string) => string
  /**
   * Of a page's variants, the one its shared URL leads to and the nav lists. Default: the first.
   */
  defaultVariant?: (variants: readonly string[]) => string | undefined
}

/** One chat runtime a page can say something for. */
export type Runtime = {
  /** As a block names it: `tanstack-ai`. */
  id: string
  /** As a sentence names it: `TanStack AI`. */
  name: string
}

/** A URL a part of the site answers under: `/docs`. Never the root, which every part would share. */
function pathOf(value: string | undefined, fallback: string, name: string) {
  const path = value ?? fallback
  if (!/^\/[^/]/.test(path) || path.endsWith("/"))
    throw new Error(
      `${name} is ${JSON.stringify(path)}: it starts with "/", names a folder and ends without one, as ${JSON.stringify(fallback)} does`
    )
  return path
}

export async function generate(config: DocsConfig): Promise<void> {
  const root = config.root
  const base = pathOf(config.basePath, "/docs", "basePath")
  const blog = pathOf(config.blogPath, "/blog", "blogPath")
  const extensions = createExtensions(config.highlight)
  const runtimes = config.runtimes ?? []
  const runtimeIds = runtimes.map((runtime) => runtime.id)
  /** A page's place under the base, as its document and its twin are filed: `index` for the base. */
  const slugOf = (path: string) =>
    path === base ? "index" : path.slice(base.length + 1)
  const contentDir = config.contentDir ?? join(root, "content")
  const generatedDir = config.generatedDir ?? join(root, "src/generated")
  const publicDir = config.publicDir ?? join(root, "public")
  const check = config.check ?? false

  type Group = { slug: string; label: string }
  type Section = { slug: string; label: string; groups?: Group[] }
  type Built = {
    meta: PageMeta
    document: MarkdownDocument
    records: SearchRecord[]
    source: string
  }

  const files = new Map<string, string>()
  /** Every page and post with its source, for the links between them. */
  const linked: LinkedPage[] = []

  /** A page's document. What a writer got wrong in a code block is told with the page's file. */
  function parsed(source: string, where: string): MarkdownDocument {
    try {
      return parseMarkdown(source, { extensions })
    } catch (error) {
      throw new Error(`${where}: ${(error as Error).message}`, { cause: error })
    }
  }

  /** Every `.md` file under `dir`, sorted so output never depends on the file system. */
  async function markdownFiles(dir: string): Promise<string[]> {
    const entries = await readdir(dir, { withFileTypes: true, recursive: true })
    return entries
      .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
      .map((entry) => join(entry.parentPath, entry.name))
      .sort()
  }

  function href(file: string): string {
    const path = relative(join(contentDir, "docs"), file).replace(/\.md$/, "")
    return path === "index" ? base : `${base}/${path.replace(/\/index$/, "")}`
  }

  function text(node: unknown): string {
    if (!node || typeof node !== "object") return ""
    const value = node as {
      type?: string
      value?: string
      children?: unknown[]
      items?: unknown[]
    }
    if (value.type === "component" && "properties" in (node as object)) {
      // Code blocks keep their source out of the prose text.
      return ""
    }
    // Inline code, highlighted at build time, reads as the code it shows: without it a sentence
    // like "With `kirana-style ui`, …" lost its subject in a search snippet.
    const source = (node as { properties?: { source?: unknown } }).properties
      ?.source
    if (value.type === "inlineComponent" && typeof source === "string")
      return source
    if (typeof value.value === "string") return value.value
    const children = [...(value.children ?? []), ...(value.items ?? [])]
    // Inline runs carry their own spaces; blocks are joined by one.
    const inline = [
      "paragraph",
      "heading",
      "emphasis",
      "strong",
      "delete",
      "link",
      "tableCell",
    ].includes(value.type ?? "")
    return children.map(text).join(inline ? "" : " ")
  }

  /** The pages the nav, the pager and `llms.txt` list: a variant source once, by its default. */
  const listed = (pages: readonly Built[]) =>
    pages.filter((page) => !page.meta.variant || page.meta.variant.default)

  /**
   * One search record per heading section, so a hit can link to the right anchor. The page's own
   * record carries its description and its frontmatter's `keywords`, which only search reads.
   */
  function records(
    meta: PageMeta,
    document: MarkdownDocument,
    keywords: readonly string[] = []
  ): SearchRecord[] {
    const out: SearchRecord[] = []
    let heading: PageHeading | undefined
    let buffer: string[] = []

    const flush = () => {
      const body = buffer.join(" ").replace(/\s+/g, " ").trim()
      if (!body && heading) return
      out.push({
        id: `${meta.href}${heading ? `#${heading.id}` : ""}`,
        href: `${meta.href}${heading ? `#${heading.id}` : ""}`,
        page: meta.title,
        section: meta.section,
        ...(heading ? { heading: heading.text } : {}),
        text: `${heading ? "" : `${[meta.description, ...keywords].join(" ")} `}${body}`.slice(
          0,
          1200
        ),
      })
      buffer = []
    }

    for (const node of document.children) {
      if (node.type === "heading" && node.depth <= 3) {
        flush()
        heading = {
          id: node.id ?? "",
          text: text(node).trim(),
          level: node.depth,
        }
        continue
      }
      buffer.push(text(node))
    }
    flush()
    return out
  }

  type Post = { meta: BlogMeta; document: MarkdownDocument }

  /** Posts under `content/blog`, newest first. */
  async function buildPosts(): Promise<Post[]> {
    const dir = join(contentDir, "blog")
    const posts: Post[] = []

    for (const file of await markdownFiles(dir).catch(() => [])) {
      const where = relative(root, file)
      const source = withFacts(
        stripNotes(await readFile(file, "utf8")),
        config.facts ?? {},
        where
      )
      const document = parsed(source, where)
      const { values: front, own } = readFrontmatter(
        document.frontmatter ?? "",
        where,
        BLOG_FIELDS
      )
      const data = await ownData(
        own,
        BLOG_FIELDS,
        config.frontmatter?.blog,
        where,
        "frontmatter.blog"
      )
      const words = source.split(/\s+/).length
      const address = `${blog}/${relative(dir, file).replace(/\.md$/, "")}`
      linked.push({ file: where, href: address, document })
      posts.push({
        meta: {
          href: address,
          file: where,
          title: front.title,
          summary: front.summary,
          date: front.date,
          author: front.author,
          tags: front.tags ?? [],
          ...(front.cover
            ? { cover: front.cover, coverAlt: front.coverAlt ?? "" }
            : {}),
          readingMinutes: Math.max(1, Math.round(words / 220)),
          headings: (document.headings ?? [])
            .filter((heading) => heading.level === 2)
            .map((heading) => ({
              id: heading.id,
              text: heading.text,
              level: heading.level,
            })),
          ...(data ? { data } : {}),
        },
        document,
      })
    }
    return posts.sort((a, b) => b.meta.date.localeCompare(a.meta.date))
  }

  async function build(): Promise<{ sections: Section[]; pages: Built[] }> {
    const list = join(contentDir, "docs/sections.json")
    const written = await readFile(list, "utf8")
    let sections: Section[]
    try {
      sections = JSON.parse(written) as Section[]
    } catch (error) {
      // What JSON says of a slip names no file.
      throw new Error(`${relative(root, list)}: ${(error as Error).message}`, {
        cause: error,
      })
    }

    const pages: Built[] = []
    const variants = config.variants ?? []
    const read = async (file: string) => {
      const where = relative(root, file)
      const source = runtimeBlocks(stripNotes(await readFile(file, "utf8")))
      for (const [, id] of source.matchAll(RUNTIME_BLOCK))
        if (!runtimeIds.includes(id!))
          throw new Error(
            `${where}: unknown runtime ${JSON.stringify(id)}; name it in the configuration's runtimes`
          )
      return withFacts(source, config.facts ?? {}, where)
    }
    /** A source's frontmatter, read before its body is narrowed. */
    const frontOf = (source: string, where: string) =>
      readFrontmatter(
        /^---\n([\s\S]*?)\n---/.exec(source)?.[1] ?? "",
        where,
        DOCS_FIELDS,
        // An override may have no frontmatter of its own.
        { partial: true }
      ).values
    /** Where a variant's override would be: `<name>/<framework>-<base>.md` beside the source. */
    const overrideOf = (file: string, variant: string) =>
      join(file.replace(/\.md$/, ""), `${variant.replace("/", "-")}.md`)

    const sources = await markdownFiles(join(contentDir, "docs"))
    const overrides = new Set<string>()
    for (const file of sources) {
      const declared = frontOf(await read(file), relative(root, file)).variants
      if (Array.isArray(declared))
        for (const variant of declared) {
          const override = overrideOf(file, String(variant))
          if (sources.includes(override)) overrides.add(override)
        }
    }

    // Told together, every page's: a writer mends them in one round.
    const problems: string[] = []
    for (const file of sources) {
      if (overrides.has(file)) continue
      const where = relative(root, file)
      const source = await read(file)
      const declared = frontOf(source, where).variants
      if (!Array.isArray(declared)) {
        await addPage(file, where, source)
        continue
      }
      const ids = declared.map(String)
      for (const id of ids)
        if (!variants.some((variant) => variant.id === id))
          throw new Error(`${where}: unknown variant ${JSON.stringify(id)}`)
      const problem = config.checkVariants?.(href(file), ids)
      if (problem) throw new Error(`${where}: ${problem}`)
      const of = href(file)
      const siblings = ids.map((id) => ({
        id,
        label: variants.find((variant) => variant.id === id)!.label,
        href: variantHref(of, id),
      }))
      const defaultId = config.defaultVariant?.(ids) ?? ids[0]
      const rewritten = (page: string, id: string) => {
        try {
          return config.rewrite?.(page, id, of) ?? page
        } catch (error) {
          problems.push(`${where} for ${id}:\n${(error as Error).message}`)
          return page
        }
      }
      for (const id of ids) {
        const known = variants.find((variant) => variant.id === id)!
        const override = overrideOf(file, id)
        // An override without frontmatter takes the source's.
        const own = overrides.has(override) ? await read(override) : undefined
        const page =
          own === undefined
            ? source
            : own.startsWith("---\n")
              ? own
              : `${/^---\n[\s\S]*?\n---\n/.exec(source)?.[0] ?? ""}${own}`
        await addPage(
          own === undefined ? file : override,
          own === undefined ? where : relative(root, override),
          rewritten(narrow(page, id, variants, runtimeIds), id),
          {
            id,
            label: known.label,
            name: known.name,
            of,
            default: defaultId === id,
            siblings,
          }
        )
      }
    }

    if (problems.length > 0) throw new Error(problems.join("\n"))

    async function addPage(
      file: string,
      where: string,
      source: string,
      variant?: PageVariant
    ) {
      // Samples may show `sx=`; prose may not, because nothing would compile it.
      const prose = source
        .replace(/```[\s\S]*?```/g, "")
        .replace(/`[^`]*`/g, "")
      if (/<[a-zA-Z][^>]*\ssx=/.test(prose)) {
        throw new Error(
          `${where}: markdown is not compiled by Kirana, so \`sx=\` would be ignored. ` +
            `Use a component from the markdown map instead.`
        )
      }
      const document = parsed(source, where)
      const { values: front, own } = readFrontmatter(
        document.frontmatter ?? "",
        where,
        DOCS_FIELDS
      )
      const data = await ownData(
        own,
        DOCS_FIELDS,
        config.frontmatter?.docs,
        where,
        "frontmatter.docs"
      )
      const section = front.section
      const known = sections.find((entry) => entry.slug === section)
      if (!known) {
        throw new Error(
          `${where}: unknown section ${JSON.stringify(section)}; add it to sections.json`
        )
      }
      const parent = front.parent
      if (parent && !known.groups?.some((group) => group.slug === parent)) {
        throw new Error(
          `${where}: unknown parent ${JSON.stringify(parent)} for section ` +
            `${JSON.stringify(section)}; add it to that section's groups in sections.json`
        )
      }
      const meta: PageMeta = {
        href: variant ? variantHref(variant.of, variant.id) : href(file),
        file: where.split(sep).join("/"),
        title: front.title,
        description: front.description,
        section,
        ...(parent ? { parent } : {}),
        order: front.order ?? 100,
        ...(front.status ? { status: front.status as PageMeta["status"] } : {}),
        ...(front.kind ? { kind: front.kind } : {}),
        ...(front.new ? { new: true } : {}),
        ...(variant ? { variant } : {}),
        ...(data ? { data } : {}),
      }
      // Search finds a variant source once, at the URL its variants share.
      const keywords = front.keywords ?? []
      const found = !variant
        ? records(meta, document, keywords)
        : variant.default
          ? records({ ...meta, href: variant.of }, document, keywords)
          : []
      pages.push({ meta, document, records: found, source })
      linked.push({
        file: where,
        href: meta.href,
        ...(variant ? { of: variant.of } : {}),
        document,
      })
    }

    // A sub-group sits where its first page sits, and its pages stay together, so
    // the pager walks the sidebar from top to bottom.
    const branchOrder = new Map<string, number>()
    for (const page of pages) {
      const key = `${page.meta.section}/${page.meta.parent}`
      if (!page.meta.parent) continue
      branchOrder.set(
        key,
        Math.min(branchOrder.get(key) ?? Infinity, page.meta.order)
      )
    }
    const rank = (meta: PageMeta) =>
      branchOrder.get(`${meta.section}/${meta.parent}`) ?? meta.order

    pages.sort((a, b) => {
      const bySection =
        sections.findIndex((s) => s.slug === a.meta.section) -
        sections.findIndex((s) => s.slug === b.meta.section)
      return (
        bySection ||
        rank(a.meta) - rank(b.meta) ||
        a.meta.order - b.meta.order ||
        (a.meta.variant?.of ?? a.meta.href).localeCompare(
          b.meta.variant?.of ?? b.meta.href
        )
      )
    })
    return { sections, pages }
  }

  function manifest(
    sections: Section[],
    pages: Built[],
    posts: Post[]
  ): string {
    const item = (page: Built) => ({
      title: page.meta.title,
      href: page.meta.variant?.of ?? page.meta.href,
      ...(page.meta.kind ? { kind: page.meta.kind } : {}),
      ...(page.meta.new ? { new: true } : {}),
    })

    // `pages` is already in reading order, so a branch is emitted the first time
    // one of its pages is seen and the rest are appended to it.
    const nav = sections
      .map((section) => {
        const nodes: NavNode[] = []
        const branches = new Map<string, { label: string; items: NavItem[] }>()
        for (const page of listed(pages).filter(
          (p) => p.meta.section === section.slug
        )) {
          const parent = page.meta.parent
          if (!parent) {
            nodes.push(item(page))
            continue
          }
          let branch = branches.get(parent)
          if (!branch) {
            const label = section.groups?.find((g) => g.slug === parent)?.label
            branch = { label: label ?? parent, items: [] }
            branches.set(parent, branch)
            nodes.push(branch)
          }
          branch.items.push(item(page))
        }
        return { slug: section.slug, label: section.label, items: nodes }
      })
      .filter((group) => group.items.length > 0)

    const json = (value: unknown) => JSON.stringify(value, null, 2)
    const packed = pack(pages.map((page) => page.meta))
    return `// @generated by ${config.generatedBy}. Do not edit.
import type { BlogMeta, NavGroup, PageMeta } from "${config.typesImport}"

/** A variant's label and name, by its id. */
const VARIANTS: Record<string, readonly [label: string, name: string]> = ${json(packed.variants)}

/**
 * The pages, packed: a page as it is, or a variant source once (what its pages share, then each
 * page's variant, URL and what only it has). Written out, every variant page would repeat its
 * source and list its siblings, which grows with the square of the variants.
 */
type Packed =
  | PageMeta
  | {
      readonly of: string
      readonly default: string
      // Partial: what a variant's override changes in its frontmatter is in that page's entry,
      // not here.
      readonly shared: Partial<Omit<PageMeta, "href" | "variant">>
      readonly pages: readonly (readonly [
        id: string,
        href: string,
        own?: Partial<PageMeta>,
      ])[]
    }
const PACKED: readonly Packed[] = ${json(packed.entries)}

export const PAGES: readonly PageMeta[] = PACKED.flatMap((entry) => {
  if (!("pages" in entry)) return [entry]
  // One list for the whole group: every sibling reads the same array.
  const siblings = entry.pages.map(([id, href]) => ({
    id,
    label: VARIANTS[id]![0],
    href,
  }))
  // \`shared\` and \`own\` are one page's fields between them.
  return entry.pages.map(([id, href, own]): PageMeta => ({
    ...(entry.shared as Omit<PageMeta, "href" | "variant">),
    ...own,
    href,
    variant: {
      id,
      label: VARIANTS[id]![0],
      name: VARIANTS[id]![1],
      of: entry.of,
      default: id === entry.default,
      siblings,
    },
  }))
})

export const NAV: readonly NavGroup[] = ${json(nav)}

/** Reading order, for the previous/next pager: a variant source once, at its shared URL. */
export const ORDER: readonly string[] = ${json(listed(pages).map((page) => page.meta.variant?.of ?? page.meta.href))}

export const POSTS: readonly BlogMeta[] = ${json(posts.map((post) => post.meta))}
`
  }

  /**
   * The pages as the manifest writes them: a variant source's pages (they follow one another) as
   * one entry, holding once what they all say and, per page, its variant, URL and the rest.
   */
  function pack(metas: readonly PageMeta[]) {
    const variants: Record<string, [string, string]> = {}
    const entries: unknown[] = []
    const same = (one: unknown, other: unknown) =>
      JSON.stringify(one) === JSON.stringify(other)
    for (let at = 0; at < metas.length;) {
      const first = metas[at]!
      if (!first.variant) {
        entries.push(first)
        at += 1
        continue
      }
      let end = at
      while (metas[end]?.variant?.of === first.variant.of) end += 1
      const group = metas.slice(at, end)
      const fields = (meta: PageMeta) =>
        Object.entries(meta).filter(
          ([key]) => key !== "href" && key !== "variant"
        )
      const shared = Object.fromEntries(
        fields(first).filter(([key, value]) =>
          group.every(
            (meta) => key in meta && same(meta[key as keyof PageMeta], value)
          )
        )
      )
      entries.push({
        of: first.variant.of,
        default: group.find((meta) => meta.variant!.default)?.variant!.id ?? "",
        shared,
        pages: group.map((meta) => {
          const variant = meta.variant!
          variants[variant.id] = [variant.label, variant.name]
          const own = Object.fromEntries(
            fields(meta).filter(([key]) => !(key in shared))
          )
          return Object.keys(own).length > 0
            ? [variant.id, meta.href, own]
            : [variant.id, meta.href]
        }),
      })
      at = end
    }
    return { variants, entries }
  }

  /** The search records apart from the manifest: they are most of its size, and only search reads them. */
  function searchModule(pages: readonly Built[]): string {
    return `// @generated by ${config.generatedBy}. Do not edit.
import type { SearchRecord } from "${config.typesImport}"

export const SEARCH: readonly SearchRecord[] = ${JSON.stringify(
      pages.flatMap((page) => page.records),
      null,
      2
    )}
`
  }

  /**
   * Each source published per variant, by the URL its variants share: their ids, the default
   * first. Apart from the manifest, so a page outside the docs, whose links to a shared URL lead
   * to the reader's variant, loads this alone.
   */
  function linksModule(pages: readonly Built[]): string {
    const links: Record<string, string[]> = {}
    for (const { meta } of pages) {
      if (!meta.variant) continue
      const ids = (links[meta.variant.of] ??= [])
      if (meta.variant.default) ids.unshift(meta.variant.id)
      else ids.push(meta.variant.id)
    }
    return `// @generated by ${config.generatedBy}. Do not edit.

/**
 * Each source published per variant, by the URL its variants share: their ids, the default first.
 * A variant's page is at \`variantHref(url, id)\` (\`@kirana-docs/core/variants.ts\`).
 */
export const VARIANT_LINKS: Readonly<Record<string, readonly string[]>> = ${JSON.stringify(links, null, 2)}
`
  }

  /**
   * Writes the days the pages last changed, and returns the file when it is new or other than it
   * was. A page that is gone loses its entry, also where git has nothing to say.
   */
  async function emitDays(pages: readonly Built[]): Promise<string[]> {
    const path = join(generatedDir, "updated.gen.ts")
    const where = relative(root, path)
    const current = await readFile(path, "utf8").catch(() => undefined)
    if (check) return current === undefined ? [where] : []

    const docs = join(contentDir, "docs")
    const metas = pages.map((page) => page.meta)
    const nameOf = (meta: PageMeta) =>
      relative(docs, join(root, meta.file!)).split(sep).join("/")
    const found = await lastChanged(docs, [...new Set(metas.map(nameOf))])
    let days: Record<string, string>
    if ("days" in found)
      days = byAddress(metas, (meta) => found.days.get(nameOf(meta)))
    else {
      const addresses = new Set(
        metas.flatMap((meta) => [meta.href, meta.variant?.of])
      )
      days = Object.fromEntries(
        Object.entries(readDays(current ?? "")).filter(([address]) =>
          addresses.has(address)
        )
      )
      console.warn(
        `content: the days in ${where} stay as they were: ${found.unknown}`
      )
    }
    const changed = await emit(path, updatedModule(days, config.generatedBy))
    return changed ? [where] : []
  }

  function pageFile(path: string): string {
    return join(generatedDir, "pages", `${slugOf(path)}.json`)
  }

  async function emit(path: string, content: string): Promise<boolean> {
    files.set(path, content)
    const current = await readFile(path, "utf8").catch(() => undefined)
    if (current === content) return false
    if (!check) {
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, content)
    }
    return true
  }

  const { sections, pages } = await build()
  const posts = await buildPosts()
  const stale: string[] = []

  for (const page of pages) {
    // The manifest already carries the frontmatter; the document does not repeat it.
    const { frontmatter: _frontmatter, ...document } = page.document
    if (await emit(pageFile(page.meta.href), `${JSON.stringify(document)}\n`)) {
      stale.push(relative(root, pageFile(page.meta.href)))
    }
  }
  for (const post of posts) {
    const { frontmatter: _front, ...document } = post.document
    const path = join(
      generatedDir,
      "pages",
      `${post.meta.href.replace(/^\//, "")}.json`
    )
    if (await emit(path, `${JSON.stringify(document)}\n`)) {
      stale.push(relative(root, path))
    }
  }
  if (
    await emit(
      join(generatedDir, "content.gen.ts"),
      manifest(sections, pages, posts)
    )
  ) {
    stale.push(relative(root, join(generatedDir, "content.gen.ts")))
  }
  if (await emit(join(generatedDir, "search.gen.ts"), searchModule(pages))) {
    stale.push(relative(root, join(generatedDir, "search.gen.ts")))
  }
  if (await emit(join(generatedDir, "links.gen.ts"), linksModule(pages))) {
    stale.push(relative(root, join(generatedDir, "links.gen.ts")))
  }
  if (config.lastModified) stale.push(...(await emitDays(pages)))
  if (
    await emit(
      join(generatedDir, "highlight.css"),
      highlightCss(config.generatedBy, config.regenerateCommand)
    )
  ) {
    stale.push(relative(root, join(generatedDir, "highlight.css")))
  }

  // The documentation, for language models: an index, the whole text, and one
  // markdown file per page, all from the same parse as the site itself.
  const SITE = config.site.url
  const body = (page: Built) =>
    plainLinks(
      plainBlocks(
        plainRuntimes(
          plainComponents(
            plainInstall(
              // Before the rest: a mark names a line of the block as it was written.
              plainChanges(
                withoutTitle(
                  page.source.replace(/^---\n[\s\S]*?\n---\n/, "").trim()
                )
              )
            ),
            config.plain ?? {}
          ),
          runtimes
        )
      ),
      SITE,
      base
    )
  /** The markdown twin of a page, as the site's static files serve it. */
  const markdownUrl = (page: Built) =>
    `${SITE}${base}/${slugOf(page.meta.href)}.md`
  /** Where the twins are written: the base, under the site's static files. */
  const twinsDir = join(publicDir, base.slice(1))

  const index = [
    ...config.site.llms,
    ...sections.flatMap((section) => {
      const items = listed(pages).filter(
        (page) => page.meta.section === section.slug
      )
      if (items.length === 0) return []
      return [
        `## ${section.label}`,
        "",
        ...items.map(
          (page) =>
            `- [${page.meta.title}](${markdownUrl(page)}): ${page.meta.description}`
        ),
        "",
      ]
    }),
  ].join("\n")

  const full = [
    `# ${config.site.fullTitle}`,
    "",
    `Every page, in reading order. Generated from the same source as ${SITE}${base}.`,
    "",
    ...listed(pages).map((page) =>
      [
        "---",
        "",
        `# ${page.meta.title}`,
        `Source: ${SITE}${page.meta.href}`,
        page.meta.status ? `Status: ${page.meta.status}` : "",
        "",
        body(page),
        "",
      ]
        .filter(Boolean)
        .join("\n")
    ),
  ].join("\n")

  if (await emit(join(publicDir, "llms.txt"), `${index}\n`))
    stale.push(relative(root, join(publicDir, "llms.txt")))
  if (await emit(join(publicDir, "llms-full.txt"), `${full}\n`))
    stale.push(relative(root, join(publicDir, "llms-full.txt")))
  const twins = new Set<string>()
  for (const page of pages) {
    const slug = slugOf(page.meta.href)
    const variant = page.meta.variant
    const header = [
      `# ${page.meta.title}`,
      `Source: ${SITE}${page.meta.href}`,
      ...(variant
        ? [
            `For: ${variant.name}`,
            `Also for: ${variant.siblings
              .filter((sibling) => sibling.id !== variant.id)
              .map((sibling) => `[${sibling.label}](${SITE}${sibling.href}.md)`)
              .join(", ")}`,
          ]
        : []),
      "",
    ].join("\n")
    // The URL a page's variants share has a twin too, the default variant's, as its page answers
    // with the default variant: a link to the shared URL (`/docs/components/button`) reads it.
    const slugs = [slug, ...(variant?.default ? [slugOf(variant.of)] : [])]
    for (const each of slugs) {
      twins.add(join(twinsDir, `${each}.md`))
      if (
        await emit(join(twinsDir, `${each}.md`), `${header}\n${body(page)}\n`)
      ) {
        stale.push(relative(root, join(twinsDir, `${each}.md`)))
      }
    }
  }

  // A page that was deleted or moved must not leave its document, or its markdown twin, behind.
  const written = new Set([...files.keys(), ...twins])
  for (const directory of [join(generatedDir, "pages"), twinsDir]) {
    const existing = await readdir(directory, {
      withFileTypes: true,
      recursive: true,
    }).catch(() => [])
    for (const entry of existing) {
      const path = join(entry.parentPath, entry.name)
      if (entry.isFile() && !written.has(path)) {
        stale.push(`${relative(root, path)} (removed)`)
        if (!check) await rm(path)
      }
    }
  }

  // After the files are written, so a page that links to one not written yet can still be read
  // while it is worked on. Told together, every page's.
  const broken =
    config.links === false
      ? []
      : await brokenLinks(linked, {
          root,
          publicDir,
          base,
          blog,
          origin: config.site.url,
          rules: config.links ?? {},
        })
  if (broken.length > 0)
    throw new Error(`Links that go nowhere:\n  ${broken.join("\n  ")}`)

  if (check && stale.length > 0) {
    console.error(
      `Generated content is stale. Run \`${config.regenerateCommand}\`:\n  ${stale.join("\n  ")}`
    )
    process.exitCode = 1
    return
  }
  console.log(
    check
      ? `content: ${pages.length} pages, ${posts.length} posts up to date`
      : `content: ${pages.length} pages, ${posts.length} posts, ${stale.length} written`
  )
}

/** Fills each `{{fact:name}}` from `facts`; a name it does not know is an error, not a blank. */
export function withFacts(
  markdown: string,
  facts: Readonly<Record<string, string>>,
  where: string
): string {
  return markdown.replace(/\{\{fact:([\w-]+)\}\}/g, (_, name: string) => {
    const value = facts[name]
    if (value === undefined)
      throw new Error(`${where}: no fact named {{fact:${name}}}`)
    return value
  })
}

/**
 * Drops HTML comments on a line of their own that are not components, such as
 * `<!-- prettier-ignore -->`, which the parser would otherwise render as text.
 * `<!-- ::name … -->` components are kept.
 */
export function stripNotes(markdown: string): string {
  // A fence is matched first and kept: a comment inside a sample is the sample's.
  return markdown.replace(
    /^(`{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$|^[ \t]*<!--(?!\s*::)[^\n]*?-->[ \t]*\n/gm,
    (found, fence?: string) => (fence ? found : "")
  )
}

/**
 * The page's own `# Title`, which the twin's header already writes, so a model reads it once.
 */
export function withoutTitle(markdown: string): string {
  return markdown.replace(/^# [^\n]*\n+/, "")
}

/** A fence's first line: what stands before it (a quote's marks, a list item's), its ticks, its info. */
const FENCE =
  /^((?:[ \t>]|(?:[-+*]|\d{1,9}[.)])[ \t]+)*)(`{3,}|~{3,})[ \t]*([\w.#+-]*)(.*)$/

/**
 * A block with added and removed lines (`add={3} remove={2}`) becomes a `diff` block, each line
 * after its sign: the twin has no colours, so unmarked, both sides would read as one text. The rest
 * of the fence is kept, its file with it. Any other block stays as it is written, and so does a
 * fence shown inside another.
 */
export function plainChanges(markdown: string): string {
  const lines = markdown.split("\n")
  const out: string[] = []
  for (let at = 0; at < lines.length; at++) {
    const opening = lines[at]!
    out.push(opening)
    const fence = FENCE.exec(opening)
    if (!fence) continue
    const [, before = "", ticks = "", lang = "", meta = ""] = fence
    // What stands before a line, as far in as the fence itself, is the page's and not the code's.
    const cut = (line: string) => {
      const outer = /^[ \t>]*/.exec(line)![0].slice(0, before.length)
      return { outer, code: line.slice(outer.length) }
    }
    const closes = (line: string) => {
      const { code } = cut(line)
      return code.includes(ticks) && /^ {0,3}(?:`+|~+)\s*$/.test(code)
    }
    let end = at + 1
    while (end < lines.length && !closes(lines[end]!)) end++
    const block = lines.slice(at + 1, end)
    const body = block.map(cut)
    const marks = marksIn(
      lang,
      meta.trim(),
      body.map((line) => line.code).join("\n")
    )
    if (marks) {
      out[out.length - 1] = `${before}${ticks}diff ${marks.rest}`.trimEnd()
      for (const [index, { outer, code }] of body.entries()) {
        const sign = marks.added.includes(index + 1)
          ? "+"
          : marks.removed.includes(index + 1)
            ? "-"
            : " "
        // An empty line may stop short of the block's own place: its sign stands there still.
        const place = code ? outer : before.replace(/[^ \t>]/g, " ")
        out.push(`${place}${sign} ${code}`.trimEnd())
      }
    } else out.push(...block)
    if (end < lines.length) out.push(lines[end]!)
    at = end
  }
  return out.join("\n")
}

/** A block's marks. The page's own parse has refused a wrong one: what is left is no block. */
function marksIn(lang: string, meta: string, source: string) {
  try {
    return lineMarks(lang, meta, source)
  } catch {
    return undefined
  }
}

/**
 * `<!-- ::start:runtime tanstack-ai -->` … `<!-- ::end:runtime -->`: what a page says for one of
 * the site's chat runtimes (`DocsConfig.runtimes`), shown when the reader has chosen it (the
 * frame's runtime switch). The short form names the runtime; it becomes the block's `name` attribute here, which
 * is how a block's markers take their arguments.
 */
export function runtimeBlocks(markdown: string): string {
  return markdown.replace(
    /<!--\s*::start:runtime\s+([\w-]+)\s*-->/g,
    '<!-- ::start:runtime name="$1" -->'
  )
}

/** A runtime's block, opened: its id is the block's `name`. */
const RUNTIME_BLOCK =
  /^[ \t]*<!--\s*::start:runtime\s+name="([\w-]+)"\s*-->[ \t]*$/gm

/**
 * A twin keeps every runtime's block, each headed by the runtime it is for, by the name the site
 * gives it.
 */
export function plainRuntimes(
  markdown: string,
  runtimes: readonly Runtime[]
): string {
  return markdown.replace(
    RUNTIME_BLOCK,
    (_match, id: string) =>
      `With ${runtimes.find((runtime) => runtime.id === id)?.name ?? id}:`
  )
}

/**
 * A block's markers (`<!-- ::start:tabs -->`, `<!-- ::end:tabs -->`) say how the site lays the
 * block out; the headings inside it already read in order, so the twin drops the markers.
 */
export function plainBlocks(markdown: string): string {
  return markdown.replace(
    /^[ \t]*<!--\s*::(?:start|end):[\w-]+\s*-->[ \t]*\n?/gm,
    ""
  )
}

/**
 * A twin is read away from the site: its links are made absolute, and a link to a docs page
 * points at that page's twin (`/docs/cli#add` becomes `<site>/docs/cli.md#add`).
 */
export function plainLinks(
  markdown: string,
  site: string,
  /** The URL the docs answer under. */
  base = "/docs"
): string {
  return markdown.replace(/\]\((\/[^)\s]*)\)/g, (_match, target: string) => {
    const [path = "", hash] = target.split("#", 2)
    const twin =
      path === base || path === `${base}/`
        ? `${base}/index.md`
        : path.startsWith(`${base}/`) && !/\.\w+$/.test(path)
          ? `${path.replace(/\/$/, "")}.md`
          : path
    return `](${site}${twin}${hash === undefined ? "" : `#${hash}`})`
  })
}

/**
 * Replaces each `<!-- ::name attr="…" -->` that has a plain version with it;
 * components without one are left as they are.
 */
export function plainComponents(
  markdown: string,
  plain: Record<string, (attributes: Record<string, string>) => string>
): string {
  return markdown.replace(
    /<!--\s*::([\w-]+)\b([^>]*?)-->/g,
    (match, name: string, rest: string) => {
      const render = plain[name]
      if (!render) return match
      const attributes = Object.fromEntries(
        [...rest.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1]!, m[2]!])
      )
      return render(attributes)
    }
  )
}

/**
 * A language model reads the markdown twin, not the rendered tabs: the
 * built-in `install` component becomes the npm commands it stands for.
 */
export function plainInstall(markdown: string): string {
  return markdown.replace(
    /<!--\s*::install\b([^>]*?)-->/g,
    (_match, attributes: string) => {
      const value = (name: string) =>
        new RegExp(`\\b${name}="([^"]*)"`).exec(attributes)?.[1] ?? ""
      const request = {
        packages: value("packages"),
        dev: value("dev"),
        run: value("run"),
        exec: value("exec"),
        create: value("create"),
        script: value("script"),
      }
      // An install is npm's command; a command to run differs by package manager, so the twin
      // writes each one.
      const lines =
        request.run || request.exec || request.create || request.script
          ? PACKAGE_MANAGERS.flatMap((manager) => [
              `# ${manager}`,
              ...installLines(manager, request),
            ])
          : installLines("npm", request)
      return ["```bash", ...lines, "```"].join("\n")
    }
  )
}
