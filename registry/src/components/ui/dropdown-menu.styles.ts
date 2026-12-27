import { css } from "@kirana-style/core"

import { axes } from "@/lib/kirana/axes"
import { menuCtx } from "@/lib/kirana/context"
import { lineHeight, shadow, space } from "@/lib/kirana/scales"
import { item, overlay, when } from "@/lib/kirana/states"
import { alpha, surface, theme } from "@/lib/kirana/tokens"
import { ringAndShadow } from "./menu.styles"
import { ANCHOR_WIDTH } from "./overlay.styles"
import { dropdownMenuScope } from "./scope.styles"

const { nova, vega, maia, mira, luma, rhea, sera } = axes.style

const PADDING = {
  [nova]: space[1],
  [vega]: space[1],
  [maia]: space[1],
  [mira]: space[1],
  [luma]: space["1.5"],
  [rhea]: space[1],
  [sera]: space["1.5"],
}

const SEPARATOR = {
  [luma]: {
    base: alpha.border50,
    [axes.menuColor.translucent]: alpha.foreground5,
  },
  [rhea]: {
    base: alpha.border50,
    [axes.menuColor.translucent]: alpha.foreground5,
  },
}

export const dropdownMenu = {
  content: css(dropdownMenuScope.anchor, {
    width: ANCHOR_WIDTH,
    minWidth: {
      base: space[32],
      [maia]: space[48],
      [luma]: space[48],
      [sera]: space[48],
    },
    padding: PADDING,
    overflowY: { ...when(overlay.ending, "hidden") },
    [menuCtx.separator]: SEPARATOR,
    boxShadow: {
      [maia]: ringAndShadow(
        `light-dark(${alpha.foreground5}, ${alpha.foreground10})`,
        shadow["2xl"]
      ),
    },
  }),

  subContent: css({
    width: "auto",
    minWidth: {
      base: "96px",
      [maia]: space[36],
      [mira]: space[32],
      [luma]: space[36],
      [sera]: space[36],
    },
    padding: PADDING,
    overflowY: { ...when(overlay.ending, "hidden") },
    [menuCtx.separator]: SEPARATOR,
    boxShadow: {
      base: ringAndShadow(alpha.foreground10, shadow.lg),
      [maia]: ringAndShadow(alpha.foreground5, shadow["2xl"]),
      [mira]: ringAndShadow(alpha.foreground10, shadow.md),
      [luma]: ringAndShadow(surface.ringSoft, shadow.lg),
      [rhea]: ringAndShadow(surface.ringSoft, shadow.lg),
      [sera]: ringAndShadow(alpha.foreground10, shadow.md),
    },
  }),

  subTrigger: css({
    gap: { [maia]: space[2], [luma]: space[2], [sera]: space[2] },
    lineHeight: { [mira]: lineHeight.xs },
    backgroundColor: { ...when(item.open, menuCtx.highlight) },
    color: { ...when(item.open, theme.accentForeground) },
  }),

  subTriggerIcon: css({
    marginInlineStart: "auto",
    rotate: { ":dir(rtl)": "180deg" },
  }),
}
