/**
 * What a page's plain Markdown is drawn as: its headings, each a link to itself, its paragraphs,
 * links, lists, inline code, quotes, pictures, rules and tables, its callouts, and a block of
 * numbered steps. `proseComponents` goes to `DocsDocument` as its `components`, with a site's own
 * in place of any of them; `proseDirectives` as its `directives`. What a site gives these parts
 * without writing them again (its colours, its logos, its callout) is `ProseLook`, round the document.
 */
import { Children, createContext, use } from "react"
import type { ComponentProps, ComponentType, ReactNode } from "react"
import { usePage } from "@kirana-docs/react/document"
import type { Directives } from "@kirana-docs/react/document"
import { useDocs } from "@kirana-docs/react/provider"
import type { Sx } from "@kirana-style/core"
import type { MarkdownComponents } from "@tanstack/markdown/react"

import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { Callout, InCallout } from "./callout"
import type { CalloutProps } from "./callout"
import { prose } from "./prose.styles"

/** What a site gives its prose: `<ProseLook value={{ … }}>` round `DocsDocument`. */
export type ProseLookProps = {
  /** The disc of a numbered heading. */
  numberSx?: Sx
  /** A link in the text. */
  linkSx?: Sx
  /** A page's logo by its address, before a link to it in a table's cell. */
  pageIcon?: (href: string) => ReactNode
  /** The site's own callout, given its kind, its title and its text. */
  Callout?: ComponentType<CalloutProps>
}
export const ProseLook = createContext<ProseLookProps>({})

/** A heading's text as a link to itself; plain where the heading has no id. */
function Anchor({
  id,
  children,
}: {
  id?: string | undefined
  children: ReactNode
}) {
  if (!id) return children
  return (
    <a href={`#${id}`} sx={prose.anchor}>
      <span sx={prose.anchorText}>{children}</span>
      <span aria-hidden="true" sx={prose.anchorMark}>
        #
      </span>
    </a>
  )
}

// Each heading is written out: a tag held in a variable is a component to JSX, and `sx` on it
// would be passed on as a prop no element knows.
/** The page's title, with its description under it on a docs page. */
function H1(props: ComponentProps<"h1">) {
  const page = usePage()
  return (
    <>
      <h1 {...props} sx={prose.h1} />
      {page?.description ? <p sx={prose.lede}>{page.description}</p> : null}
    </>
  )
}

/** A heading that starts with a number and a full stop is a step of a guide. */
const NUMBERED = /^(\d+)\.\s+/

function H2({ children, ...props }: ComponentProps<"h2">) {
  const { numberSx } = use(ProseLook)
  // The renderer gives the text as a list beside what else the heading holds.
  const parts = Children.toArray(children)
  const first = parts[0]
  const number = typeof first === "string" ? NUMBERED.exec(first) : null
  if (!number)
    return (
      <h2 {...props} sx={prose.h2}>
        <Anchor id={props.id}>{children}</Anchor>
      </h2>
    )
  return (
    <h2 {...props} sx={[prose.h2, prose.numbered]}>
      <span sx={[prose.number, numberSx]}>{number[1]}</span>
      <Anchor id={props.id}>
        {(first as string).slice(number[0].length)}
        {parts.slice(1)}
      </Anchor>
    </h2>
  )
}

/** Set inside a block of steps, where each third-level heading is one. */
const InSteps = createContext(false)

/** `<!-- ::start:steps -->` … `<!-- ::end:steps -->`. */
export function Steps({ children }: { children?: ReactNode }) {
  return (
    <InSteps value>
      <div sx={prose.steps}>{children}</div>
    </InSteps>
  )
}

function H3({ children, ...props }: ComponentProps<"h3">) {
  const step = use(InSteps)
  return (
    <h3 {...props} sx={[prose.h3, step ? prose.step : null]}>
      {step ? <span aria-hidden="true" sx={prose.disc} /> : null}
      <Anchor id={props.id}>{children}</Anchor>
    </h3>
  )
}

function H4({ children, ...props }: ComponentProps<"h4">) {
  return (
    <h4 {...props} sx={prose.h4}>
      <Anchor id={props.id}>{children}</Anchor>
    </h4>
  )
}

/** Set inside a table's cell, where inline code keeps to one line. */
const InCell = createContext(false)

/** Inline code, coloured when the site is built: the engine gives it as markup. */
function InlineCode({ html }: { html: string }) {
  return (
    <code
      sx={[prose.code, use(InCell) ? prose.codeCell : null]}
      // Where the engine's stylesheet colours inline code.
      data-slot="code-inline"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

/** A paragraph, for a site's own part that writes prose as the page's own does. */
export function Paragraph(props: ComponentProps<"p">) {
  return <p {...props} sx={[prose.p, use(InCallout) ? prose.pCallout : null]} />
}

/** A link, the app's own, for a site's part that writes one as the page's prose does. */
export function ProseLink({
  href = "",
  children,
  ...props
}: ComponentProps<"a">) {
  const { Link } = useDocs()
  const { linkSx, pageIcon } = use(ProseLook)
  const icon = use(InCell) ? pageIcon?.(href.split("#")[0]!) : null
  return (
    <Link
      {...props}
      href={href}
      sx={[prose.a, icon ? prose.withIcon : null, linkSx]}
    >
      {icon}
      {children}
    </Link>
  )
}

/**
 * A callout's title is plain text, from the `> [!NOTE] Title` line: what it has between backticks
 * is set as code. A line that names no title has its kind's name there, which is not shown.
 */
function TitledCallout({
  kind,
  title,
  children,
}: {
  kind: string
  title?: string
  children?: ReactNode
}) {
  const { Callout: Drawn = Callout } = use(ProseLook)
  const named = title !== undefined && title.toLowerCase() !== kind
  return (
    <Drawn
      kind={kind}
      title={
        named
          ? title.split("`").map((part, index) =>
              index % 2 === 1 ? (
                <code key={index} sx={prose.code}>
                  {part}
                </code>
              ) : (
                part
              )
            )
          : undefined
      }
    >
      {children}
    </Drawn>
  )
}

/** What each tag of a page's Markdown is drawn as. */
export const proseComponents: MarkdownComponents = {
  h1: H1,
  h2: H2,
  h3: H3,
  h4: H4,
  p: Paragraph,
  a: ProseLink,
  ul: (props) => <ul {...props} sx={[prose.list, prose.ul]} />,
  ol: (props) => <ol {...props} sx={[prose.list, prose.ol]} />,
  li: (props) => <li {...props} sx={prose.li} />,
  code: (props) => <code {...props} sx={prose.code} />,
  "md-inline-code": InlineCode,
  blockquote: (props) => <blockquote {...props} sx={prose.blockquote} />,
  img: (props) => <img {...props} sx={prose.image} />,
  hr: () => <Separator sx={prose.separator} />,
  table: ({ children, ...props }) => (
    <div sx={prose.table}>
      <Table {...props}>{children}</Table>
    </div>
  ),
  thead: TableHeader,
  tbody: TableBody,
  tr: TableRow,
  th: (props) => <TableHead {...props} sx={prose.cell} />,
  td: (props) => (
    <InCell value>
      <TableCell {...props} sx={[prose.cell, prose.cellText]} />
    </InCell>
  ),
  "md-callout": TitledCallout,
}

/** The directives prose has of its own. */
export const proseDirectives: Directives = { steps: Steps }
