/**
 * `<!-- ::props rows="…" -->`: a component's props, one to a row: its name, then its type with
 * its default beside it and what it does below, so a long type has the row's width and the
 * description is never squeezed into a column of its own. `rows` is a JSON list of
 * `[name, type, default, description]`, URI-encoded so it can be an attribute. Rows that cannot
 * be read are said on the page, not left out in silence.
 */
import type { Directives } from "@kirana-docs/react/document"
import { codeSpans, readProps } from "@kirana-docs/react/reference"
import type { Sx } from "@kirana-style/core"

import { propsTable } from "./props-table.styles"

/** The table's words, for a site in another language. */
const WORDS = {
  label: "Props",
  prop: "Prop",
  about: "Type, default and what it does",
  fallback: "default",
  problem: "The props table could not be read.",
}

/** A sentence, what it has between backticks set as code. */
function Sentence({ text }: { text: string }) {
  return codeSpans(text).map((piece, at) =>
    piece.code ? (
      <code key={at} sx={propsTable.code}>
        {piece.text}
      </code>
    ) : (
      piece.text
    )
  )
}

export function PropsTable({
  rows,
  words,
  sx,
}: {
  /** The props, as the directive carries them. */
  rows?: string
  /** The table's words, each in place of the default's. */
  words?: Partial<typeof WORDS>
  sx?: Sx
}) {
  const said = { ...WORDS, ...words }
  const { rows: list, problem } = readProps(rows)
  if (list.length === 0 && !problem) return null
  return (
    <>
      {problem ? (
        <p sx={propsTable.problem} data-problem="">
          {said.problem} <Sentence text={problem} />
        </p>
      ) : null}
      {list.length > 0 ? (
        <div
          sx={[propsTable.table, problem ? propsTable.afterProblem : null, sx]}
          role="table"
          aria-label={said.label}
        >
          <div sx={propsTable.head} role="row">
            <span role="columnheader">{said.prop}</span>
            <span role="columnheader">{said.about}</span>
          </div>
          {list.map((prop) => (
            <div key={prop.name} sx={propsTable.row} role="row">
              <code sx={propsTable.name} role="rowheader">
                {prop.name}
              </code>
              <div sx={propsTable.about} role="cell">
                {prop.type || prop.fallback ? (
                  <span sx={propsTable.type}>
                    {prop.type}
                    {prop.fallback ? (
                      <span sx={propsTable.fallback}>
                        {said.fallback} {prop.fallback}
                      </span>
                    ) : null}
                  </span>
                ) : null}
                {prop.description ? (
                  <span sx={propsTable.description}>
                    <Sentence text={prop.description} />
                  </span>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </>
  )
}

/** The table's directive, for `DocsDocument` beside the prose's. */
export const propsDirectives: Directives = { props: PropsTable }
