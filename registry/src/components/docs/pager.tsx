/**
 * The pages before and after this one, in the navigation's order: as two cards side by side under
 * an article (`Pager`), and as two arrows for a page's tools (`PagerArrows`). Which pages those are is the
 * engine's (`neighbours`); this file is the markup and the styles.
 */
import type { ReactNode } from "react"
import type { PageMeta } from "@kirana-docs/core/types"
import { useDocs } from "@kirana-docs/react/provider"
import { props as styleProps } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"

import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import { pager } from "./pager.styles"

type Neighbours = {
  previous?: Pick<PageMeta, "href" | "title"> | undefined
  next?: Pick<PageMeta, "href" | "title"> | undefined
  /** What a link is called before its page's title: "Previous", "Next". */
  previousLabel?: string
  nextLabel?: string
}

/** `small`: the arrow beside a card's label on a narrow screen, where the card has no tile. */
function Back({ small = false }: { small?: boolean }) {
  return (
    <IconPlaceholder
      lucide="ArrowLeftIcon"
      tabler="IconArrowLeft"
      hugeicons="ArrowLeft02Icon"
      phosphor="ArrowLeftIcon"
      remixicon="RiArrowLeftLine"
      aria-hidden="true"
      {...styleProps(small ? pager.small : pager.icon)}
    />
  )
}

function Forward({ small = false }: { small?: boolean }) {
  return (
    <IconPlaceholder
      lucide="ArrowRightIcon"
      tabler="IconArrowRight"
      hugeicons="ArrowRight02Icon"
      phosphor="ArrowRightIcon"
      remixicon="RiArrowRightLine"
      aria-hidden="true"
      {...styleProps(small ? pager.small : pager.icon)}
    />
  )
}

export function Pager({
  previous,
  next,
  previousLabel = "Previous",
  nextLabel = "Next",
  label = "Pagination",
  sx,
  tileSx,
  tile,
}: Neighbours & {
  /** The landmark's name, read out and not shown. */
  label?: string
  sx?: Sx
  /** The arrow's tile, after the default's: a site's colour or picture for it. */
  tileSx?: Sx
  /** What a tile holds, in place of the arrow: a site's own drawing for each side. */
  tile?: (side: "previous" | "next") => ReactNode
}) {
  const { Link } = useDocs()

  if (!previous && !next) return null

  return (
    <nav sx={[pager.nav, sx]} aria-label={label}>
      {previous ? (
        <Link href={previous.href} sx={pager.link}>
          <span sx={[pager.tile, tileSx]} aria-hidden="true">
            {tile ? tile("previous") : <Back />}
          </span>
          <span sx={pager.copy}>
            <span sx={pager.label}>
              <Back small />
              {previousLabel}
            </span>
            <span sx={pager.title}>{previous.title}</span>
          </span>
        </Link>
      ) : null}
      {next ? (
        <Link href={next.href} sx={[pager.link, pager.next]}>
          <span sx={pager.copy}>
            <span sx={[pager.label, pager.labelEnd]}>
              {nextLabel}
              <Forward small />
            </span>
            <span sx={pager.title}>{next.title}</span>
          </span>
          <span sx={[pager.tile, tileSx]} aria-hidden="true">
            {tile ? tile("next") : <Forward />}
          </span>
        </Link>
      ) : null}
    </nav>
  )
}

export function PagerArrows({
  previous,
  next,
  previousLabel = "Previous",
  nextLabel = "Next",
  sx,
}: Neighbours & { sx?: Sx }) {
  const { Link } = useDocs()

  if (!previous && !next) return null

  return (
    <span sx={[pager.arrows, sx]}>
      {previous ? (
        <Link
          href={previous.href}
          sx={pager.arrow}
          aria-label={`${previousLabel}: ${previous.title}`}
        >
          <Back />
        </Link>
      ) : null}
      {next ? (
        <Link
          href={next.href}
          sx={pager.arrow}
          aria-label={`${nextLabel}: ${next.title}`}
        >
          <Forward />
        </Link>
      ) : null}
    </span>
  )
}
