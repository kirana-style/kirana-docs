/**
 * `<!-- ::anatomy tree="Dialog.Root|no element[Dialog.Trigger,Dialog.Portal[…]]" -->`: a
 * component's parts as an outline, a row each, indented under the part that holds it, so the
 * outline is the markup. The tree is `Label|note[child,child]`, a note saying what is true of the
 * part ("optional", "once for each"), several apart by ` · `, each a small pill after the name; a
 * part whose note starts "no element" has its name in a dashed pill. `rest` lists the parts the
 * outline does not hold, so none is left out. A tree whose brackets do not match is said on the
 * page.
 */
import type { Directives } from "@kirana-docs/react/document"
import { codeSpans, readAnatomy, readRest } from "@kirana-docs/react/reference"
import type { AnatomyPart } from "@kirana-docs/react/reference"
import type { Sx } from "@kirana-style/core"

import { anatomy } from "./anatomy.styles"

/** The outline's words, for a site in another language. */
const WORDS = {
  label: "Anatomy",
  caption:
    "Each row is a part, written inside the part it is indented under. A dashed name is a part that draws no element of its own.",
  rest: "Parts this outline does not hold:",
  problem: "The anatomy could not be read whole.",
}

function Row({ part, nested }: { part: AnatomyPart; nested: boolean }) {
  return (
    <li sx={[anatomy.row, nested ? anatomy.nested : null]}>
      <span sx={anatomy.head}>
        <code sx={[anatomy.label, part.element ? null : anatomy.ghost]}>
          {part.label}
        </code>
        {part.notes.map((note) => (
          <span key={note} sx={anatomy.note}>
            {note}
          </span>
        ))}
      </span>
      {part.parts.length > 0 ? <Rows parts={part.parts} nested /> : null}
    </li>
  )
}

// A list without its markers is still a list to a screen reader: the role says so to the
// browsers that would drop it with the markers.
function Rows({
  parts,
  nested,
}: {
  parts: readonly AnatomyPart[]
  nested: boolean
}) {
  return (
    <ul sx={nested ? anatomy.branch : anatomy.outline} role="list">
      {parts.map((part, at) => (
        <Row key={`${part.label}-${at}`} part={part} nested={nested} />
      ))}
    </ul>
  )
}

export function Anatomy({
  tree,
  rest,
  words,
  sx,
}: {
  /** The parts, as the directive carries them. */
  tree?: string
  /** The parts the outline does not hold, apart by commas. */
  rest?: string
  /** The outline's words, each in place of the default's. */
  words?: Partial<typeof WORDS>
  sx?: Sx
}) {
  const said = { ...WORDS, ...words }
  const { parts, problem } = readAnatomy(tree)
  const others = readRest(rest)
  if (parts.length === 0 && !problem) return null
  return (
    <>
      {problem ? (
        <p sx={anatomy.problem} data-problem="">
          {said.problem}{" "}
          {codeSpans(problem).map((piece, at) =>
            piece.code ? (
              <code key={at} sx={anatomy.code}>
                {piece.text}
              </code>
            ) : (
              piece.text
            )
          )}
        </p>
      ) : null}
      {parts.length > 0 ? (
        <figure
          sx={[anatomy.figure, problem ? anatomy.afterProblem : null, sx]}
          aria-label={said.label}
        >
          <Rows parts={parts} nested={false} />
          <figcaption sx={anatomy.caption}>
            {said.caption}
            {others.length > 0 ? ` ${said.rest}` : null}
          </figcaption>
          {others.length > 0 ? (
            <div sx={anatomy.rest}>
              {others.map((each) => (
                <code key={each} sx={anatomy.chip}>
                  {each}
                </code>
              ))}
            </div>
          ) : null}
        </figure>
      ) : null}
    </>
  )
}

/** The outline's directive, for `DocsDocument` beside the prose's. */
export const anatomyDirectives: Directives = { anatomy: Anatomy }
