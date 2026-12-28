/**
 * `<!-- ::start:cards -->` … `<!-- ::end:cards -->` round an ordinary list: each entry a card,
 * `- [Title](/docs/page): what it is about`. A card that leads somewhere is one link; an entry
 * with no link, or with no text after its title, is a card too. `columns="3"` draws a long list
 * as smaller cards, three to a row.
 *
 * The cards are the ones a section's pages are drawn as (`section-cards`). That one lists a whole
 * section by itself; this one lists what a writer chose, in their words, and leads anywhere.
 */
import type { ReactNode } from "react"
import type { Directives } from "@kirana-docs/react/document"
import { useCards } from "@kirana-docs/react/lists"
import type { CardEntry } from "@kirana-docs/react/lists"
import { useDocs } from "@kirana-docs/react/provider"
import { props as styleProps } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"

import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import { cards } from "./cards.styles"
import { sectionCards } from "./section-cards.styles"

/** Another site's address, which the app's router does not follow. */
const ELSEWHERE = /^(?:https?:)?\/\//i

function Card({
  entry: { href, title, description },
  icon,
  dense,
}: {
  entry: CardEntry
  icon: ReactNode
  dense: boolean
}) {
  const { Link } = useDocs()
  const elsewhere = href !== undefined && ELSEWHERE.test(href)
  const look = [
    sectionCards.card,
    dense ? sectionCards.cardDense : null,
    href === undefined ? cards.still : null,
  ]
  const content = (
    <>
      {icon ? <span sx={cards.icon}>{icon}</span> : null}
      <span sx={sectionCards.title}>
        {title}
        {elsewhere ? (
          <IconPlaceholder
            lucide="ArrowUpRightIcon"
            tabler="IconArrowUpRight"
            hugeicons="ArrowUpRightIcon"
            phosphor="ArrowUpRightIcon"
            remixicon="RiArrowRightUpLine"
            aria-hidden="true"
            {...styleProps(cards.elsewhere)}
          />
        ) : null}
      </span>
      {description.length > 0 ? (
        <span sx={sectionCards.description}>{description}</span>
      ) : null}
    </>
  )
  if (href === undefined) return <div sx={look}>{content}</div>
  if (elsewhere)
    return (
      <a href={href} sx={look}>
        {content}
      </a>
    )
  return (
    <Link href={href} sx={look}>
      {content}
    </Link>
  )
}

export function Cards({
  columns,
  icon,
  children,
  sx,
}: {
  /** `3` for a long list; two to a row otherwise. */
  columns?: string
  /** A card's icon by its address: `cards: (props) => <Cards {...props} icon={…} />`. */
  icon?: (href: string) => ReactNode
  children?: ReactNode
  sx?: Sx
}) {
  const entries = useCards(children)
  if (entries.length === 0) return null
  const dense = columns === "3"
  return (
    // Without its markers it is still a list to a screen reader: the role says so.
    <ul
      role="list"
      sx={[sectionCards.grid, dense ? sectionCards.dense : null, sx]}
    >
      {entries.map((entry, at) => (
        <li key={at} sx={cards.item}>
          <Card
            entry={entry}
            icon={entry.href === undefined ? null : icon?.(entry.href)}
            dense={dense}
          />
        </li>
      ))}
    </ul>
  )
}

/** The cards' directive, for `DocsDocument` beside the prose's. */
export const cardsDirectives: Directives = { cards: Cards }
