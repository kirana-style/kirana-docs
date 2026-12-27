import { css, select } from "@kirana-style/core"

import { axes } from "@/lib/kirana/axes"
import {
  blur,
  breakpoint,
  containerSize,
  fontSize,
  fontWeight,
  leading,
  letterSpacing,
  lineHeight,
  shadow,
  space,
  zIndex,
} from "@/lib/kirana/scales"
import { alpha, font, radius, surface, theme } from "@/lib/kirana/tokens"

const { nova, vega, lyra, maia, mira, luma, rhea, sera } = axes.style

const PADDING = space[4]

export const dialog = {
  overlay: css({
    position: "fixed",
    inset: 0,
    isolation: "isolate",
    zIndex: zIndex.overlay,
    backgroundColor: {
      base: "rgb(0 0 0 / 0.1)",
      [maia]: "rgb(0 0 0 / 0.8)",
      [mira]: "rgb(0 0 0 / 0.8)",
      [luma]: "rgb(0 0 0 / 0.3)",
      [rhea]: "rgb(0 0 0 / 0.3)",
      [sera]: "rgb(0 0 0 / 0.2)",
    },
    backdropFilter: {
      base: `blur(${blur.xs})`,
      [luma]: `blur(${blur.sm})`,
      [rhea]: `blur(${blur.sm})`,
      [sera]: `blur(${blur.sm})`,
    },
  }),

  content: css({
    position: "fixed",
    top: "50%",
    left: "50%",
    zIndex: zIndex.popover,
    display: "grid",
    width: "100%",
    translate: "-50% -50%",
    outlineStyle: "none",
    backgroundColor: theme.popover,
    color: theme.popoverForeground,
    maxWidth: {
      base: "calc(100% - 2rem)",
      [breakpoint.sm]: {
        base: containerSize.sm,
        [vega]: containerSize.md,
        [maia]: containerSize.md,
        [luma]: containerSize.md,
        [rhea]: containerSize.md,
        [sera]: containerSize.md,
      },
    },
    gap: {
      base: space[4],
      [vega]: space[6],
      [maia]: space[6],
      [luma]: space[6],
      [rhea]: space[6],
      [sera]: space[6],
    },
    padding: {
      base: PADDING,
      [vega]: space[6],
      [maia]: space[6],
      [luma]: space[6],
      [rhea]: space[6],
      [sera]: space[6],
    },
    borderRadius: {
      base: radius.xl,
      [lyra]: "0",
      [maia]: radius["4xl"],
      [luma]: radius["4xl"],
      [rhea]: `min(${radius["4xl"]}, 24px)`,
      [sera]: "0",
    },
    boxShadow: {
      base: `0 0 0 1px ${alpha.foreground10}`,
      [maia]: `0 0 0 1px ${alpha.foreground5}`,
      [luma]: `0 0 0 1px ${surface.ringSoft}, ${shadow.xl}`,
      [rhea]: `0 0 0 1px ${surface.ringSoft}, ${shadow.xl}`,
      [sera]: `0 0 0 1px ${alpha.foreground10}, ${shadow.md}`,
    },
    fontSize: { base: fontSize.sm, [lyra]: fontSize.xs, [mira]: fontSize.xs },
    lineHeight: {
      base: lineHeight.sm,
      [lyra]: leading.relaxed,
      [mira]: leading.relaxed,
    },
  }),

  inner: css({ display: "inherit", gap: "inherit", outlineStyle: "none" }),

  close: css({
    position: "absolute",
    top: {
      base: space[2],
      [vega]: space[4],
      [maia]: space[4],
      [luma]: space[4],
      [rhea]: space[4],
      [sera]: space[5],
    },
    insetInlineEnd: {
      base: space[2],
      [vega]: space[4],
      [maia]: space[4],
      [luma]: space[4],
      [rhea]: space[4],
      [sera]: space[5],
    },
    backgroundColor: {
      [luma]: theme.secondary,
      [rhea]: theme.secondary,
      [sera]: theme.secondary,
    },
  }),

  header: css({
    display: "flex",
    flexDirection: "column",
    gap: {
      base: space[2],
      [lyra]: space[1],
      [mira]: space[1],
      [luma]: space["1.5"],
      [rhea]: space["1.5"],
    },
    textAlign: { [lyra]: "start" },
  }),

  footer: css({
    display: "flex",
    flexDirection: { base: "column-reverse", [breakpoint.sm]: "row" },
    justifyContent: { [breakpoint.sm]: "flex-end" },
    gap: space[2],
    marginInline: { [nova]: `calc(${PADDING} * -1)` },
    marginBottom: { [nova]: `calc(${PADDING} * -1)` },
    padding: { [nova]: PADDING },
    borderTopWidth: { [nova]: "1px" },
    borderTopStyle: { [nova]: "solid" },
    borderTopColor: { [nova]: theme.border },
    borderEndStartRadius: { [nova]: radius.xl },
    borderEndEndRadius: { [nova]: radius.xl },
    backgroundColor: { [nova]: alpha.muted50 },
  }),

  title: css({
    fontFamily: font.heading,
    fontWeight: { base: fontWeight.medium, [sera]: fontWeight.semibold },
    fontSize: {
      [nova]: fontSize.base,
      [lyra]: fontSize.sm,
      [maia]: fontSize.base,
      [mira]: fontSize.sm,
      [luma]: fontSize.base,
      [rhea]: fontSize.base,
      [sera]: fontSize.lg,
    },
    lineHeight: { base: "1", [lyra]: lineHeight.sm, [mira]: lineHeight.sm },
    letterSpacing: { [sera]: letterSpacing.wider },
    textTransform: { [sera]: "uppercase" },
  }),

  description: css({
    color: theme.mutedForeground,
    fontSize: { base: fontSize.sm, [lyra]: fontSize.xs, [mira]: fontSize.xs },
    lineHeight: {
      base: lineHeight.sm,
      [lyra]: leading.relaxed,
      [mira]: leading.relaxed,
      [sera]: leading.relaxed,
    },
    marginTop: { [sera]: space["0.5"] },
    [select.child("a")]: {
      textDecorationLine: "underline",
      textUnderlineOffset: "3px",
    },
    [select.child("a:hover")]: { color: theme.foreground },
  }),
}
