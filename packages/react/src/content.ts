/**
 * Reading the content a block directive is given. The renderer hands it over as elements: a list
 * is an element of whatever the document draws a list as, with its items as children.
 */
import { Children, isValidElement } from "react"
import type { ReactElement, ReactNode } from "react"

export type DrawnAs = (tag: string) => unknown

type Content = ReactElement<{ children?: ReactNode; [prop: string]: unknown }>

/** Whether a node is what the document draws one of these tags as. */
export function isDrawn(
  drawnAs: DrawnAs,
  node: ReactNode,
  ...tags: string[]
): node is Content {
  return isValidElement(node) && tags.some((tag) => node.type === drawnAs(tag))
}

/** Children as one flat list, without the blank text at its start. */
export function partsOf(children: ReactNode): ReactNode[] {
  const parts = Children.toArray(children)
  const start = parts.findIndex(
    (part) => typeof part !== "string" || part.trim() !== ""
  )
  return start < 0 ? [] : parts.slice(start)
}
