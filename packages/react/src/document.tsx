/**
 * A page's document, rendered: the parsed tree the engine wrote, drawn with the frame's own
 * components, with the site's directives where the Markdown names them.
 */
import { createContext, useContext, useMemo } from "react"
import type { ComponentType, ReactNode } from "react"
import type { PageMeta } from "@kirana-docs/core/types"
import type { MarkdownDocument } from "@tanstack/markdown"
import { Markdown } from "@tanstack/markdown/react"
import type { MarkdownComponents } from "@tanstack/markdown/react"

/**
 * What `<!-- ::name attr="…" -->` renders, by name: a component that takes the directive's
 * attributes as props, and its content as children for a block (`<!-- ::start:name -->` …
 * `<!-- ::end:name -->`).
 */
export type Directives = Readonly<Record<string, ComponentType<never>>>

/** What stands in for a directive no one registered. */
export type UnknownDirective = ComponentType<{ name: string }>

const Registered = createContext<{
  directives: Directives
  Unknown: UnknownDirective
}>({ directives: {}, Unknown: Missing })

const Page = createContext<PageMeta | undefined>(undefined)

/** Says so on the page: a directive that rendered nothing would be a hole nobody sees. */
function Missing({ name }: { name: string }) {
  return (
    <p data-unknown-directive={name}>
      Unknown directive {JSON.stringify(name)}: register it in the document's
      directives.
    </p>
  )
}

/**
 * A directive has no tag of its own, so the renderer writes `md-comment-component` with its name
 * and its attributes as JSON, both always. One component for every document, so a registry
 * written again on each render remounts nothing.
 */
function Directive({
  "data-component": name,
  "data-attributes": attributes,
  children,
}: {
  "data-component": string
  "data-attributes": string
  children?: ReactNode
}) {
  const { directives, Unknown } = useContext(Registered)
  const Component = directives[name] as
    | ComponentType<Record<string, unknown>>
    | undefined
  if (!Component) return <Unknown name={name} />
  return (
    <Component {...(JSON.parse(attributes) as Record<string, unknown>)}>
      {children}
    </Component>
  )
}

/** The docs page being rendered, for what is drawn inside it; undefined outside one (a blog post). */
export function usePage(): PageMeta | undefined {
  return useContext(Page)
}

export function DocsDocument({
  document,
  components,
  directives = {},
  unknown = Missing,
  page,
}: {
  /** The page's parsed document, as the engine generated it. */
  document: MarkdownDocument
  /** What each Markdown tag renders as: the frame's own. */
  components?: MarkdownComponents
  directives?: Directives
  unknown?: UnknownDirective
  /** The page the document is of, which `usePage` gives to what is inside it. */
  page?: PageMeta
}) {
  const all = useMemo(
    (): MarkdownComponents => ({
      ...components,
      "md-comment-component": Directive,
    }),
    [components]
  )
  const registered = useMemo(
    () => ({ directives, Unknown: unknown }),
    [directives, unknown]
  )
  return (
    <Page value={page}>
      <Registered value={registered}>
        <Markdown components={all}>{document}</Markdown>
      </Registered>
    </Page>
  )
}
