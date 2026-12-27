/**
 * Where each component of a library is: from the pages a site publishes once per framework and
 * base, a row a component and a column a combination, with the page a component has there. A
 * component or a base is in it once a page of it is written, and no list of names is kept.
 */
import { useCallback, useMemo, useState, useSyncExternalStore } from "react"
import { isBranch } from "@kirana-docs/core/types"
import type { NavGroup, PageMeta } from "@kirana-docs/core/types"

import { useComponentDocs } from "./components.tsx"
import type { Combination } from "./components.tsx"
import { usePage } from "./document.tsx"
import { useDocs } from "./provider.tsx"

/** A framework and base the components are published in: a column of a framework's table. */
export type MatrixColumn = {
  /** The variant's id, `vue/reka`. */
  readonly id: string
  /** Its framework's id, `vue`. */
  readonly framework: string
  /** Its base's name, `Reka UI`. */
  readonly base: string
}

export type MatrixFramework = {
  readonly id: string
  readonly label: string
  readonly columns: readonly MatrixColumn[]
}

export type MatrixRow = {
  readonly title: string
  /** The address the component's variants share. */
  readonly href: string
  readonly new: boolean
  /** The component's page in each combination that has one, by the column's id. */
  readonly pages: Readonly<Record<string, string>>
  /** The one base every page of it is on, in a library that has several. */
  readonly only?: string
}

export type Matrix = {
  /** The frameworks, each with its columns, in the order the site has its combinations. */
  readonly frameworks: readonly MatrixFramework[]
  readonly columns: readonly MatrixColumn[]
  /** The components, in the navigation's order. */
  readonly rows: readonly MatrixRow[]
  /** How many bases there are, a base in two frameworks counted once. */
  readonly bases: number
  /** How many components have a page in every column. */
  readonly everywhere: number
  /** How many components are on one base alone. */
  readonly exclusive: number
  /** That base, when every such component is on the same one. */
  readonly sole?: string
}

/** A variant's two names: its combination's, or the two halves of its own label. */
function named(
  id: string,
  label: string,
  combination: Combination | undefined
): { framework: { id: string; label: string }; base: string } {
  const halves = label.split(" · ")
  const framework = id.split("/")[0]!
  return {
    framework: combination?.framework ?? {
      id: framework,
      label: halves.length > 1 ? halves[0]! : framework,
    },
    base: combination?.base ?? halves.at(-1)!,
  }
}

/**
 * The matrix of a section: its pages that are a variant of a component, read with the site's
 * combinations, which give the columns their order and their names. A variant no combination
 * names comes after them, named by the halves of its own label (`Vue · Reka UI`).
 */
export function componentsMatrix(
  nav: readonly NavGroup[],
  pages: readonly PageMeta[],
  section: string | undefined,
  combinations: readonly Combination[] = []
): Matrix {
  const listed = (
    nav.find((group) => group.slug === section)?.items ?? []
  ).flatMap((node) => (isBranch(node) ? node.items : [node]))
  const labels = new Map<string, string>()
  const found = new Map<
    string,
    { title: string; new: boolean; pages: Record<string, string> }
  >()
  for (const page of pages) {
    const variant = page.variant
    if (page.section !== section || !variant) continue
    labels.set(variant.id, variant.label)
    const row = found.get(variant.of) ?? {
      title: page.title,
      new: false,
      pages: {},
    }
    found.set(variant.of, row)
    row.new ||= page.new === true
    row.pages[variant.id] = page.href
    // A site may hand over one variant's page alone: its siblings say where the others are.
    for (const sibling of variant.siblings) {
      if (!labels.has(sibling.id)) labels.set(sibling.id, sibling.label)
      row.pages[sibling.id] ??= sibling.href
    }
  }

  const order = [
    ...combinations.map((combination) => combination.id),
    ...labels.keys(),
  ].filter((id, index, ids) => labels.has(id) && ids.indexOf(id) === index)
  const frameworks: { id: string; label: string; columns: MatrixColumn[] }[] =
    []
  for (const id of order) {
    const { framework, base } = named(
      id,
      labels.get(id)!,
      combinations.find((combination) => combination.id === id)
    )
    let group = frameworks.find((each) => each.id === framework.id)
    if (!group) {
      group = { ...framework, columns: [] }
      frameworks.push(group)
    }
    group.columns.push({ id, framework: framework.id, base })
  }
  const columns = frameworks.flatMap((framework) => framework.columns)
  const bases = new Set(columns.map((column) => column.base)).size

  // As the sidebar lists them, then any the navigation lacks, as the pages have them.
  const hrefs = [...listed.map((item) => item.href), ...found.keys()].filter(
    (href, index, all) => found.has(href) && all.indexOf(href) === index
  )
  const rows = hrefs.map((href): MatrixRow => {
    const row = found.get(href)!
    const item = listed.find((each) => each.href === href)
    const on = new Set(
      columns
        .filter((column) => column.id in row.pages)
        .map((each) => each.base)
    )
    return {
      title: item?.title ?? row.title,
      href,
      new: row.new || item?.new === true,
      pages: row.pages,
      ...(on.size === 1 && bases > 1 ? { only: [...on][0]! } : {}),
    }
  })
  const owners = new Set(rows.flatMap((row) => (row.only ? [row.only] : [])))
  return {
    frameworks,
    columns,
    rows,
    bases,
    everywhere: rows.filter((row) =>
      columns.every((column) => column.id in row.pages)
    ).length,
    exclusive: rows.filter((row) => row.only).length,
    ...(owners.size === 1 ? { sole: [...owners][0]! } : {}),
  }
}

/** Which of the components a table shows: all, those on one base alone, or those missing somewhere. */
export type MatrixFilter = "all" | "only" | "partial"

/**
 * The rows a table of these columns shows under a filter. "Missing somewhere" is among the
 * columns shown, and leaves out a component that is one base's alone: it is missing by design.
 */
export function matrixRows(
  matrix: Matrix,
  columns: readonly MatrixColumn[],
  filter: MatrixFilter
): MatrixRow[] {
  return matrix.rows.filter((row) =>
    filter === "only"
      ? row.only !== undefined
      : filter === "partial"
        ? row.only === undefined &&
          columns.some((column) => !(column.id in row.pages))
        : true
  )
}

/** Of a framework's columns, those a component has a page in and those it lacks. */
export function coverage(
  row: MatrixRow,
  framework: MatrixFramework
): { on: MatrixColumn[]; off: MatrixColumn[] } {
  return {
    on: framework.columns.filter((column) => column.id in row.pages),
    off: framework.columns.filter((column) => !(column.id in row.pages)),
  }
}

/** How many components have a page in a column. */
export function pagesIn(matrix: Matrix, column: MatrixColumn): number {
  return matrix.rows.filter((row) => column.id in row.pages).length
}

/**
 * A name as a mark of two letters, where there is no room for the name: the first letters of
 * its first two words (`Base UI` is `BU`), or of its one word (`Radix` is `Ra`).
 */
export function markOf(name: string): string {
  const words = name.split(/[\s-]+/).filter(Boolean)
  return words.length > 1
    ? `${words[0]![0]}${words[1]![0]}`
    : (words[0] ?? "").slice(0, 2)
}

/** The choice that shows every framework at once. */
export const ALL_FRAMEWORKS = "all"

const never = () => () => {}

/**
 * A section's matrix as a reader looks at it: one framework's table at a time, the first to
 * begin with, or every framework at once (`ALL_FRAMEWORKS`), under a filter. With no section
 * named it is the section of the page it is on. `hydrated` is false on a server and on the
 * first render, for a site that draws its links only once the page runs.
 */
export function useComponentsMatrix(section?: string): {
  matrix: Matrix
  /** The framework shown: its id, or `ALL_FRAMEWORKS`. */
  framework: string
  chooseFramework: (framework: string) => void
  filter: MatrixFilter
  chooseFilter: (filter: MatrixFilter) => void
  /** The columns shown: the framework's, or all of them. */
  columns: readonly MatrixColumn[]
  /** The rows shown, under the filter. */
  rows: readonly MatrixRow[]
  hydrated: boolean
} {
  const { nav, pages } = useDocs()
  const { combinations } = useComponentDocs()
  const own = usePage()?.section
  const matrix = useMemo(
    () => componentsMatrix(nav, pages, section ?? own, combinations),
    [nav, pages, section, own, combinations]
  )
  const [chosen, setChosen] = useState<string>()
  const [filter, setFilter] = useState<MatrixFilter>("all")
  const hydrated = useSyncExternalStore(
    never,
    () => true,
    () => false
  )
  // A framework's own table is the one read at a glance, so the first is shown.
  const framework =
    chosen === ALL_FRAMEWORKS ||
    matrix.frameworks.some((each) => each.id === chosen)
      ? chosen!
      : (matrix.frameworks[0]?.id ?? ALL_FRAMEWORKS)
  const columns =
    framework === ALL_FRAMEWORKS
      ? matrix.columns
      : matrix.frameworks.find((each) => each.id === framework)!.columns
  const chooseFilter = useCallback((next: MatrixFilter) => setFilter(next), [])
  // A filter that names what the library has none of shows everything.
  const applied = filter === "only" && matrix.exclusive === 0 ? "all" : filter
  return {
    matrix,
    framework,
    chooseFramework: setChosen,
    filter: applied,
    chooseFilter,
    columns,
    rows: useMemo(
      () => matrixRows(matrix, columns, applied),
      [matrix, columns, applied]
    ),
    hydrated,
  }
}
