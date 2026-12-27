import { css } from "@kirana-style/core"

import { axes } from "@/lib/kirana/axes"
import { fontSize, lineHeight, space, zIndex } from "@/lib/kirana/scales"
import { side } from "@/lib/kirana/states"
import { radius, theme } from "@/lib/kirana/tokens"
import { TRANSFORM_ORIGIN } from "./overlay.styles"
import { tooltipScope } from "./scope.styles"

const { lyra, maia, luma, rhea, sera } = axes.style

const TOP = side.top.base
const BOTTOM = side.bottom.base
const LEFT = side.left.base
const RIGHT = side.right.base
const INLINE_START = side.inlineStart.base
const INLINE_END = side.inlineEnd.base

const OUT = `calc(${space[1]} * -1)`

const NUDGED = {
  [LEFT]: "-1.5px 0",
  [RIGHT]: "1.5px 0",
  [INLINE_START]: "-1.5px 0",
  [INLINE_END]: "1.5px 0",
}

export const tooltip = {
  positioner: css({ isolation: "isolate", zIndex: zIndex.popover }),

  content: css(tooltipScope.anchor, {
    zIndex: zIndex.popover,
    display: "inline-flex",
    width: "fit-content",
    maxWidth: "20rem",
    alignItems: "center",
    gap: space["1.5"],
    paddingInline: space[3],
    paddingBlock: space["1.5"],
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    backgroundColor: theme.foreground,
    color: theme.background,
    transformOrigin: TRANSFORM_ORIGIN,
    paddingInlineEnd: { ':has([data-slot="kbd"])': space["1.5"] },
    borderRadius: {
      base: radius.md,
      [lyra]: "0",
      [maia]: radius["2xl"],
      [luma]: radius.xl,
      [rhea]: radius.xl,
      [sera]: "0",
    },
  }),

  arrow: css({
    zIndex: zIndex.popover,
    width: space["2.5"],
    height: space["2.5"],
    rotate: "45deg",
    backgroundColor: theme.foreground,
    fill: theme.foreground,
    borderRadius: { base: "2px", [lyra]: "0", [sera]: "0" },
    top: { [BOTTOM]: space[1] },
    bottom: { [TOP]: `calc(${space["2.5"]} * -1)` },
    right: { [LEFT]: OUT, [INLINE_START]: OUT },
    left: { [RIGHT]: OUT, [INLINE_END]: OUT },
    translate: {
      base: "0 calc(-50% - 2px)",
      [LEFT]: "0 0",
      [RIGHT]: "0 0",
      [INLINE_START]: "0 0",
      [INLINE_END]: "0 0",
      [maia]: { base: "0 calc(-50% - 2px)", ...NUDGED },
      [luma]: { base: "0 calc(-50% - 2px)", ...NUDGED },
      [rhea]: { base: "0 calc(-50% - 2px)", ...NUDGED },
      [sera]: {
        base: "0 calc(-50% - 2px)",
        [LEFT]: "0 0",
        [RIGHT]: "0 0",
        [INLINE_START]: "-1.5px 0",
        [INLINE_END]: "1.5px 0",
      },
    },
  }),

  arrowArk: css({
    "--arrow-size": space["2.5"],
    "--arrow-background": theme.foreground,
  }),
  arrowTipArk: css({
    borderRadius: { base: "2px", [lyra]: "0", [sera]: "0" },
    translate: {
      [tooltipScope.within('[data-placement^="top"]')]: "0 -2px",
      [tooltipScope.within('[data-placement^="bottom"]')]: "0 2px",
      [tooltipScope.within('[data-placement^="left"]')]: "-2px 0",
      [tooltipScope.within('[data-placement^="right"]')]: "2px 0",
    },
  }),
}
