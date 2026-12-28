/** The shapes the generator writes and the app reads. Hand-written, so `typecheck` never needs the engine. */

/** A page's own frontmatter, after validation. */
export type PageMeta = {
  /** Route path, `/docs/styling/conditions`. */
  readonly href: string
  /**
   * The Markdown file the page comes from, relative to the app's root, `content/docs/cli.md`: for
   * a variant's page its override, where it has one. Absent on a page the engine did not write.
   */
  readonly file?: string
  readonly title: string
  readonly description: string
  /** The sidebar group this page belongs to. */
  readonly section: string
  /** The collapsible sub-group inside that section, when the section has any. */
  readonly parent?: string
  /** Position inside its section. */
  readonly order: number
  /** Stated on the page when it is not the finished story. */
  readonly status?: "planned" | "partial"
  /**
   * What a reference page documents, shown as a badge in the sidebar:
   * `api`, `config`, `cli`, `diagnostics`; free text, shown as written.
   */
  readonly kind?: string
  /** Recently added (`new: true`): the sidebar marks it. */
  readonly new?: boolean
  /**
   * The variant this page documents, when its source is published once per variant (a component
   * per framework and base, `variants.ts`): which one, the neutral URL every variant shares (the
   * one the nav, search and pager use), and the page's siblings, for the links between them.
   */
  readonly variant?: PageVariant
  /**
   * The page's own fields, as the site's schema for its collection returned them (`frontmatter` in
   * the configuration). A site types it by its own `PageMeta`, which the manifest imports.
   */
  readonly data?: Readonly<Record<string, unknown>>
}

export type PageVariant = {
  readonly id: string
  readonly label: string
  readonly name: string
  /** The URL the variants share, `/docs/components/button`; it redirects to the default. */
  readonly of: string
  /** The first variant the source lists: the one the nav, search and `llms.txt` stand for. */
  readonly default: boolean
  readonly siblings: readonly {
    readonly id: string
    readonly label: string
    readonly href: string
  }[]
}

export type PageHeading = {
  readonly id: string
  readonly text: string
  readonly level: number
}

/** A page as the nav lists it; its description is its page's (`PAGES`), not repeated here. */
export type NavItem = {
  readonly title: string
  readonly href: string
  readonly kind?: string
  readonly new?: boolean
}

/** A collapsible sub-group of pages inside a section. */
export type NavBranch = {
  readonly label: string
  readonly items: readonly NavItem[]
}

export type NavNode = NavItem | NavBranch

export type NavGroup = {
  /** The section's slug from `sections.json`, so a layout can group sections into tabs. */
  readonly slug: string
  readonly label: string
  readonly items: readonly NavNode[]
}

/** Which of the two a nav node is. A branch has children; a page has an href. */
export function isBranch(node: NavNode): node is NavBranch {
  return "items" in node
}

/** Every page in the nav, sub-groups included. */
export function flattenNav(groups: readonly NavGroup[]): NavItem[] {
  return groups.flatMap((group) =>
    group.items.flatMap((node) => (isBranch(node) ? [...node.items] : [node]))
  )
}

/** One searchable slice of a page: everything under one heading. */
export type SearchRecord = {
  readonly id: string
  readonly href: string
  readonly page: string
  readonly section: string
  readonly heading?: string
  readonly text: string
}

export type BlogMeta = {
  readonly href: string
  readonly file: string
  readonly title: string
  readonly summary: string
  /** ISO date, `2026-09-16`. */
  readonly date: string
  readonly author: string
  readonly tags: readonly string[]
  /** An image URL for the post's card and header, with its description. */
  readonly cover?: string
  readonly coverAlt?: string
  readonly readingMinutes: number
  readonly headings: readonly PageHeading[]
  /** The post's own fields, as the site's schema for the blog returned them. */
  readonly data?: Readonly<Record<string, unknown>>
}
