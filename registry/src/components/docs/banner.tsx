/**
 * One strip above the whole site, for a notice: a line of text, a link after it, and a button
 * that dismisses it for good. For the layout's `banner`, where it scrolls away with the page and
 * the sidebar keeps count of its height:
 *
 *     <DocsLayout banner={<Banner id="v1" href="/blog/v1" action="Read more">Version 1 is out.</Banner>} …>
 *
 * `id` names the notice: a new one is shown to a reader who dismissed the last. A site that writes
 * its pages on a server puts `bannerScript(id)` (`@kirana-docs/react/banner`) in its `<head>`, and
 * a notice already dismissed is then never drawn, not even for the first moment.
 */
import type { ReactNode } from "react"
import { useBanner } from "@kirana-docs/react/banner"
import { useDocs } from "@kirana-docs/react/provider"
import { props as styleProps } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"

import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import { banner } from "./banner.styles"

/** The strip's words, for a site in another language. */
const WORDS = { label: "Notice", dismiss: "Dismiss the notice" }

export function Banner({
  id,
  href,
  action = "Read more",
  words,
  children,
  sx,
}: {
  /** The notice's own name: what a reader dismisses. */
  id: string
  /** Where the notice leads. */
  href?: string
  /** The link's text. */
  action?: ReactNode
  /** The strip's words, each in place of the default's. */
  words?: Partial<typeof WORDS>
  children: ReactNode
  /** The strip itself: a site's own colours. */
  sx?: Sx
}) {
  const { Link } = useDocs()
  const { dismissed, dismiss } = useBanner(id)
  const said = { ...WORDS, ...words }
  if (dismissed) return null
  return (
    <section aria-label={said.label} sx={[banner.root, sx]}>
      <p sx={banner.text}>
        {children}
        {href ? (
          <>
            {" "}
            <Link href={href} sx={banner.link}>
              {action}
            </Link>
          </>
        ) : null}
      </p>
      <button
        type="button"
        aria-label={said.dismiss}
        title={said.dismiss}
        onClick={dismiss}
        sx={banner.dismiss}
      >
        <IconPlaceholder
          lucide="XIcon"
          tabler="IconX"
          hugeicons="Cancel01Icon"
          phosphor="XIcon"
          remixicon="RiCloseLine"
          aria-hidden="true"
          {...styleProps(banner.icon)}
        />
      </button>
    </section>
  )
}
