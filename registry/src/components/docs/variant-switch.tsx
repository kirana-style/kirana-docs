/**
 * `<!-- ::frameworks -->`, which the engine writes under the title of a page published once per
 * variant (a component for each framework and base): a switch between the variants the page has
 * in its own framework. Each is a link to its own address, so a search engine reaches every one,
 * and following one also saves it as the reader's choice for the site. A page with one variant
 * in its framework, or none, draws nothing.
 */
import { useVariants } from "@kirana-docs/react/components"
import type { Directives } from "@kirana-docs/react/document"
import { useDocs } from "@kirana-docs/react/provider"
import { revealTab } from "@kirana-docs/react/tabs"
import type { Sx } from "@kirana-style/core"

import { variantSwitch } from "./variant-switch.styles"

/** The switch's name for a screen reader: what the variants are of. */
const named = (framework: string | undefined) =>
  framework ? `${framework} variants` : "Variants"

export function VariantSwitch({
  label = named,
  sx,
  listSx,
  linkSx,
}: {
  /** The switch's name, from the framework's; `undefined` where the variants name none. */
  label?: (framework: string | undefined) => string
  sx?: Sx
  /** The switch's frame, and a link in it: the page's own is `"[aria-current]"`. */
  listSx?: Sx
  linkSx?: Sx
}) {
  const { Link } = useDocs()
  const { framework, variants, choose } = useVariants()
  if (variants.length < 2) return null
  return (
    <nav aria-label={label(framework)} sx={[variantSwitch.root, sx]}>
      <ul sx={[variantSwitch.list, listSx]}>
        {variants.map((variant) => (
          <li key={variant.id} sx={variantSwitch.item}>
            <Link
              href={variant.href}
              aria-current={variant.current ? "page" : undefined}
              sx={[
                variantSwitch.link,
                variant.current ? variantSwitch.current : null,
                linkSx,
              ]}
              onClick={() => choose(variant.id)}
              onFocus={revealTab}
            >
              {variant.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** The directive keeps the name the engine writes it under. */
export const variantSwitchDirectives: Directives = { frameworks: VariantSwitch }
