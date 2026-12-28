import { css } from "@kirana-style/core"

import { space } from "@/lib/kirana/scales"
import { theme } from "@/lib/kirana/tokens"

/** What a chosen list adds to the cards of `section-cards.styles`. */
export const cards = {
  // The card fills its place in the row, as tall as its neighbours.
  item: css({
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    listStyleType: "none",
  }),
  // A card that leads nowhere does not answer the pointer.
  still: css({ backgroundColor: { "*": null, base: theme.background } }),
  icon: css({ display: "block", marginBlockEnd: space[2] }),
  // After a title that leads to another site, on its line.
  elsewhere: css({
    display: "inline",
    width: "0.875rem",
    height: "0.875rem",
    marginInlineStart: space[1],
    verticalAlign: "-0.125rem",
    color: theme.mutedForeground,
    scale: { ":dir(rtl)": "-1 1" },
  }),
}
