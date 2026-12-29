/**
 * `<!-- ::components-matrix -->`: where each component of a library is, as a table read one
 * framework at a time. A row is a component; a column one of the framework's bases, and a cell
 * a tick that opens the component's page there, or a dash. "All frameworks" is the overview: a
 * column a framework, and in a cell a mark for each of its bases, filled where the component
 * has a page. A second choice narrows the rows to the components one base has alone, or to
 * those missing somewhere.
 *
 * It reads the pages the site hands the provider, and the site's combinations for the columns'
 * order and names, so a component or a base is listed the day its page is written. With no
 * `section` it is the section of the page it is on. `links="hydrated"` draws the ticks as links
 * only once the page runs, for a site whose build follows every link a page holds.
 */
import type { ReactNode } from "react"
import type { Directives } from "@kirana-docs/react/document"
import {
  ALL_FRAMEWORKS,
  coverage,
  markOf,
  pagesIn,
  useComponentsMatrix,
} from "@kirana-docs/react/matrix"
import type {
  Matrix,
  MatrixColumn,
  MatrixFilter,
} from "@kirana-docs/react/matrix"
import { useDocs } from "@kirana-docs/react/provider"
import { revealTab } from "@kirana-docs/react/tabs"
import { props as styleProps } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { visuallyHidden } from "@/components/ui/visually-hidden.styles"
import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import { componentsMatrix } from "./components-matrix.styles"

const many = (count: number, one: string, more: string) =>
  `${count} ${count === 1 ? one : more}`

/** The matrix's words, for a site in another language. */
const WORDS = {
  component: "Component",
  frameworks: "Framework",
  all: "All frameworks",
  shown: "Components shown",
  every: "All",
  /** The filter for the components one base has alone: named for that base when it is one. */
  only: (base: string | undefined) => (base ? `${base} only` : "One base only"),
  partial: "Missing somewhere",
  /** What the table comes to. Every number is counted from the pages. */
  summary: (matrix: Matrix) =>
    `${many(matrix.rows.length, "component", "components")} in ${many(matrix.frameworks.length, "framework", "frameworks")}, on ${many(matrix.bases, "base", "bases")}. ${matrix.everywhere} of them ${matrix.everywhere === 1 ? "is" : "are"} on every one.`,
  caption: (framework: string | undefined) =>
    framework
      ? `Each component, and the bases it is on with ${framework}`
      : "Each component, and how many of each framework's bases it is on",
  bases: (count: number) => many(count, "base", "bases"),
  /** How many of the components a column has. */
  count: (pages: number, of: number) => `${pages} of ${of}`,
  /** A tick's name: the page it opens. */
  page: (component: string, framework: string, base: string) =>
    `${component} on ${framework} with ${base}`,
  on: (framework: string, base: string) => `On ${framework} with ${base}`,
  off: (framework: string, base: string) => `Not on ${framework} with ${base}`,
  /** The overview's cell, said in full. */
  covered: (framework: string, on: string[], off: string[]) =>
    on.length === 0
      ? `Not on ${framework}`
      : `On ${framework} with ${on.join(", ")}${off.length > 0 ? `; not with ${off.join(", ")}` : ""}`,
  none: "none",
  /** A framework's name in the overview, as a button. */
  show: (framework: string) => `${framework}: show its bases by name`,
  fresh: "New",
  empty: "Every component is on each of these bases.",
  legendYes: "Has a page there: the tick opens it",
  legendNo: "Not on that base",
  legendMarks:
    "A mark is one of the framework's bases, filled where the component has a page. A framework's name shows its bases by name.",
}
type Words = Partial<typeof WORDS>

function Tick() {
  return (
    <IconPlaceholder
      lucide="CheckIcon"
      tabler="IconCheck"
      hugeicons="Tick02Icon"
      phosphor="CheckIcon"
      remixicon="RiCheckLine"
      aria-hidden="true"
      {...styleProps(componentsMatrix.tick)}
    />
  )
}

/** Beside a component one base has alone: that base's own mark, or the words. */
function Only({ words, own }: { words: string; own: ReactNode }) {
  return own ? (
    <>
      <span sx={visuallyHidden}> {words}</span>
      <span
        sx={[componentsMatrix.logo, componentsMatrix.logoOnly]}
        aria-hidden="true"
        title={words}
      >
        {own}
      </span>
    </>
  ) : (
    <span sx={componentsMatrix.only}>{words}</span>
  )
}

/** A base's mark: the site's own where it gives one, else the first letters of its name. */
function Mark({
  column,
  own,
  on,
}: {
  column: MatrixColumn
  own: ReactNode
  on: boolean
}) {
  return own ? (
    <span sx={[componentsMatrix.logo, on ? null : componentsMatrix.logoOff]}>
      {own}
    </span>
  ) : (
    <span sx={[componentsMatrix.mark, on ? componentsMatrix.markOn : null]}>
      {markOf(column.base)}
    </span>
  )
}

export function ComponentsMatrix({
  section,
  links,
  mark = () => null,
  words,
  sx,
  listSx,
  tabSx,
}: {
  /** The section's slug; the page's own section where none is named. */
  section?: string
  /** `hydrated` to draw the ticks as links only once the page runs. */
  links?: string
  /**
   * A base's own mark, its logo say, in place of the first letters of its name; nothing for a base
   * that has none. It also follows the name of a component that base has alone, in place of the words.
   */
  mark?: (column: MatrixColumn) => ReactNode
  /** The matrix's words, each in place of the default's. */
  words?: Words
  sx?: Sx
  /** The two rows of choices, and a choice in them. */
  listSx?: Sx
  tabSx?: Sx
}) {
  const { Link } = useDocs()
  const {
    matrix,
    framework,
    chooseFramework,
    filter,
    chooseFilter,
    rows,
    hydrated,
  } = useComponentsMatrix(section)
  const said = { ...WORDS, ...words }
  if (matrix.rows.length === 0) return null

  const linked = links !== "hydrated" || hydrated
  const shown = matrix.frameworks.find((each) => each.id === framework)
  /** The mark of the one base a component is on. */
  const sole = (row: Matrix["rows"][number]) => {
    const column = matrix.frameworks
      .flatMap((each) => each.columns)
      .find((each) => each.id in row.pages)!
    return mark(column)
  }
  return (
    <div sx={[componentsMatrix.root, sx]}>
      <p sx={componentsMatrix.summary}>{said.summary(matrix)}</p>
      <Tabs
        value={framework}
        onValueChange={(next) => chooseFramework(String(next))}
      >
        <TabsList
          variant="line"
          aria-label={said.frameworks}
          sx={[componentsMatrix.list, listSx]}
        >
          {matrix.frameworks.map((each) => (
            <TabsTrigger
              key={each.id}
              value={each.id}
              sx={[componentsMatrix.tab, tabSx]}
              onFocus={revealTab}
            >
              {each.label}
            </TabsTrigger>
          ))}
          <TabsTrigger
            value={ALL_FRAMEWORKS}
            sx={[componentsMatrix.tab, tabSx]}
            onFocus={revealTab}
          >
            {said.all}
          </TabsTrigger>
        </TabsList>
        <TabsContent value={framework} sx={componentsMatrix.panel}>
          <Tabs
            value={filter}
            onValueChange={(next) => chooseFilter(next as MatrixFilter)}
          >
            <TabsList
              aria-label={said.shown}
              sx={[componentsMatrix.list, listSx]}
            >
              <TabsTrigger value="all" sx={[componentsMatrix.tab, tabSx]}>
                {said.every}
              </TabsTrigger>
              {matrix.exclusive > 0 ? (
                <TabsTrigger value="only" sx={[componentsMatrix.tab, tabSx]}>
                  {said.only(matrix.sole)}
                </TabsTrigger>
              ) : null}
              <TabsTrigger value="partial" sx={[componentsMatrix.tab, tabSx]}>
                {said.partial}
              </TabsTrigger>
            </TabsList>
            <TabsContent value={filter} sx={componentsMatrix.frame}>
              <Table>
                <TableCaption sx={visuallyHidden}>
                  {said.caption(shown?.label)}
                </TableCaption>
                <TableHeader>
                  <TableRow>
                    <TableHead
                      scope="col"
                      sx={[componentsMatrix.name, componentsMatrix.nameHead]}
                    >
                      {said.component}
                    </TableHead>
                    {shown
                      ? shown.columns.map((column) => (
                          <TableHead
                            key={column.id}
                            scope="col"
                            sx={componentsMatrix.head}
                          >
                            <span sx={componentsMatrix.headName}>
                              <span aria-hidden="true">
                                <Mark column={column} own={mark(column)} on />
                              </span>
                              {column.base}
                            </span>
                            <span sx={componentsMatrix.count}>
                              {said.count(
                                pagesIn(matrix, column),
                                matrix.rows.length
                              )}
                            </span>
                          </TableHead>
                        ))
                      : matrix.frameworks.map((each) => (
                          <TableHead
                            key={each.id}
                            scope="col"
                            sx={componentsMatrix.head}
                          >
                            <Tooltip>
                              <TooltipTrigger
                                render={
                                  <button
                                    type="button"
                                    aria-label={said.show(each.label)}
                                    sx={componentsMatrix.headButton}
                                    onClick={() => chooseFramework(each.id)}
                                  />
                                }
                              >
                                {each.label}
                              </TooltipTrigger>
                              <TooltipContent>
                                <span sx={componentsMatrix.key}>
                                  {each.columns.map((column) => (
                                    <span
                                      key={column.id}
                                      sx={componentsMatrix.keyLine}
                                    >
                                      {mark(column) ? (
                                        <span
                                          sx={[
                                            componentsMatrix.logo,
                                            componentsMatrix.keyLogo,
                                          ]}
                                        >
                                          {mark(column)}
                                        </span>
                                      ) : (
                                        <span sx={componentsMatrix.keyMark}>
                                          {markOf(column.base)}
                                        </span>
                                      )}
                                      {column.base}
                                    </span>
                                  ))}
                                </span>
                              </TooltipContent>
                            </Tooltip>
                            <span sx={componentsMatrix.count}>
                              {said.bases(each.columns.length)}
                            </span>
                          </TableHead>
                        ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.href}>
                      <TableHead scope="row" sx={componentsMatrix.name}>
                        <Link href={row.href} sx={componentsMatrix.nameLink}>
                          {row.title}
                        </Link>
                        {row.new ? (
                          <>
                            <span sx={visuallyHidden}> {said.fresh}</span>
                            <span
                              sx={componentsMatrix.fresh}
                              aria-hidden="true"
                              title={said.fresh}
                            />
                          </>
                        ) : null}
                        {row.only ? (
                          <Only words={said.only(row.only)} own={sole(row)} />
                        ) : null}
                      </TableHead>
                      {shown
                        ? shown.columns.map((column) => {
                            const href = row.pages[column.id]
                            return (
                              <TableCell
                                key={column.id}
                                sx={componentsMatrix.cell}
                              >
                                {href && linked ? (
                                  <Link
                                    href={href}
                                    aria-label={said.page(
                                      row.title,
                                      shown.label,
                                      column.base
                                    )}
                                    sx={componentsMatrix.yes}
                                  >
                                    <Tick />
                                  </Link>
                                ) : href ? (
                                  <span sx={componentsMatrix.yes}>
                                    <Tick />
                                    <span sx={visuallyHidden}>
                                      {said.on(shown.label, column.base)}
                                    </span>
                                  </span>
                                ) : (
                                  <span sx={componentsMatrix.no}>
                                    <span aria-hidden="true">–</span>
                                    <span sx={visuallyHidden}>
                                      {said.off(shown.label, column.base)}
                                    </span>
                                  </span>
                                )}
                              </TableCell>
                            )
                          })
                        : matrix.frameworks.map((each) => {
                            const { on, off } = coverage(row, each)
                            return (
                              <TableCell
                                key={each.id}
                                sx={componentsMatrix.cell}
                              >
                                <span sx={componentsMatrix.cover}>
                                  <span
                                    sx={componentsMatrix.marks}
                                    aria-hidden="true"
                                  >
                                    {each.columns.map((column) => (
                                      <Mark
                                        key={column.id}
                                        column={column}
                                        own={mark(column)}
                                        on={column.id in row.pages}
                                      />
                                    ))}
                                  </span>
                                  <span aria-hidden="true">
                                    {on.length === 0
                                      ? said.none
                                      : said.count(
                                          on.length,
                                          each.columns.length
                                        )}
                                  </span>
                                  <span sx={visuallyHidden}>
                                    {said.covered(
                                      each.label,
                                      on.map((column) => column.base),
                                      off.map((column) => column.base)
                                    )}
                                  </span>
                                </span>
                              </TableCell>
                            )
                          })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {rows.length === 0 ? (
                <p sx={componentsMatrix.empty}>{said.empty}</p>
              ) : null}
            </TabsContent>
          </Tabs>
          {shown ? (
            <p sx={componentsMatrix.legend}>
              <span sx={componentsMatrix.legendItem}>
                <Tick /> {said.legendYes}
              </span>
              <span sx={componentsMatrix.legendItem}>
                <span aria-hidden="true">–</span> {said.legendNo}
              </span>
            </p>
          ) : (
            <p sx={componentsMatrix.legend}>{said.legendMarks}</p>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

/** The matrix's directive, for `DocsDocument` beside the prose's. */
export const componentsMatrixDirectives: Directives = {
  "components-matrix": ComponentsMatrix,
}
