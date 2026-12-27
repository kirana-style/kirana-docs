import { css } from "@kirana-style/core"

import { axes } from "@/lib/kirana/axes"
import {
  fontSize,
  fontWeight,
  leading,
  lineHeight,
  shadow,
  space,
  zIndex,
} from "@/lib/kirana/scales"
import { alpha, radius, surface, theme } from "@/lib/kirana/tokens"
import { ringAndShadow } from "./menu.styles"
import { TRANSFORM_ORIGIN } from "./overlay.styles"

const { vega, lyra, maia, mira, luma, rhea, sera } = axes.style

const XS = { fontSize: fontSize.xs, lineHeight: lineHeight.xs }

export const popover = {
  positioner: css({ isolation: "isolate", zIndex: zIndex.popover }),

  content: css({
    zIndex: zIndex.popover,
    display: "flex",
    width: space[72],
    flexDirection: "column",
    gap: {
      base: space["2.5"],
      [vega]: space[4],
      [maia]: space[4],
      [mira]: space[4],
      [luma]: space[4],
      [rhea]: space[4],
      [sera]: space[4],
    },
    padding: {
      base: space["2.5"],
      [vega]: space[4],
      [maia]: space[4],
      [luma]: space[4],
      [rhea]: space[4],
      [sera]: space[4],
    },
    transformOrigin: TRANSFORM_ORIGIN,
    outlineStyle: "none",
    borderRadius: {
      base: radius.lg,
      [vega]: radius.md,
      [lyra]: "0",
      [maia]: radius["2xl"],
      [luma]: radius["3xl"],
      [rhea]: radius["3xl"],
      [sera]: "0",
    },
    backgroundColor: theme.popover,
    color: theme.popoverForeground,
    fontSize: { base: fontSize.sm, [lyra]: XS.fontSize, [mira]: XS.fontSize },
    lineHeight: {
      base: lineHeight.sm,
      [lyra]: XS.lineHeight,
      [mira]: XS.lineHeight,
    },
    boxShadow: {
      base: ringAndShadow(alpha.foreground10, shadow.md),
      [maia]: ringAndShadow(alpha.foreground5, shadow["2xl"]),
      [luma]: ringAndShadow(surface.ringSoft, shadow.lg),
      [rhea]: ringAndShadow(surface.ringSoft, shadow.lg),
    },
  }),

  header: css({
    display: "flex",
    flexDirection: "column",
    gap: {
      base: space["0.5"],
      [vega]: space[1],
      [lyra]: space[1],
      [maia]: space[1],
      [mira]: space[1],
      [luma]: space[1],
      [rhea]: space[1],
      [sera]: space[1],
    },
    fontSize: { base: fontSize.sm, [lyra]: XS.fontSize, [mira]: XS.fontSize },
    lineHeight: {
      base: lineHeight.sm,
      [lyra]: XS.lineHeight,
      [mira]: XS.lineHeight,
    },
  }),

  title: css({
    fontWeight: { base: fontWeight.medium, [sera]: fontWeight.semibold },
    fontSize: {
      [lyra]: fontSize.sm,
      [maia]: fontSize.base,
      [mira]: fontSize.sm,
      [luma]: fontSize.base,
      [rhea]: fontSize.base,
      [sera]: fontSize.xs,
    },
    lineHeight: {
      [lyra]: lineHeight.sm,
      [maia]: lineHeight.base,
      [mira]: lineHeight.sm,
      [luma]: lineHeight.base,
      [rhea]: lineHeight.base,
      [sera]: lineHeight.xs,
    },
    textTransform: { [sera]: "uppercase" },
  }),

  description: css({
    color: theme.mutedForeground,
    fontSize: { [lyra]: fontSize.xs, [sera]: fontSize.sm },
    lineHeight: { [lyra]: leading.relaxed, [sera]: leading.relaxed },
    marginTop: { [sera]: space["0.5"] },
  }),
}
