import { css, recipe, relation, select } from "@kirana-style/core"

import { axes } from "@/lib/kirana/axes"
import {
  breakpoint,
  fontSize,
  fontWeight,
  leading,
  lineHeight,
  space,
  spacing,
} from "@/lib/kirana/scales"
import { alpha, radius, theme } from "@/lib/kirana/tokens"

const { vega, lyra, maia, mira, luma, rhea, sera } = axes.style

/** The alert, read by its title and description. */
export const alertScope = relation("alert")

const WITH_ICON = ":has(> svg)"

const links = {
  [select.descendant("a")]: {
    textDecorationLine: "underline",
    textUnderlineOffset: "3px",
  },
  [select.descendant("a:hover")]: { color: theme.foreground },
}

export const alert = {
  scope: css(alertScope.anchor),

  root: recipe({
    base: {
      position: "relative",
      display: "grid",
      width: "100%",
      gap: { base: space["0.5"], [sera]: space[1] },
      columnGap: {
        [WITH_ICON]: {
          base: space[2],
          [vega]: spacing(2.5),
          [maia]: spacing(2.5),
          [mira]: spacing(1.5),
          [luma]: spacing(2.5),
          [rhea]: spacing(2.5),
          [sera]: spacing(2.5),
        },
      },
      gridTemplateColumns: { [WITH_ICON]: "auto 1fr" },
      borderRadius: {
        base: radius.lg,
        [lyra]: "0",
        [luma]: radius["2xl"],
        [rhea]: radius["2xl"],
        [sera]: "0",
      },
      borderWidth: "1px",
      borderColor: theme.border,
      paddingInlineStart: {
        base: space["2.5"],
        [vega]: space[4],
        [maia]: space[4],
        [mira]: space[2],
        [luma]: space[4],
        [rhea]: space[4],
        [sera]: space[4],
      },
      paddingInlineEnd: {
        base: space["2.5"],
        ':has([data-slot="alert-action"])': spacing(18),
        [vega]: {
          base: space[4],
          ':has([data-slot="alert-action"])': spacing(18),
        },
        [maia]: {
          base: space[4],
          ':has([data-slot="alert-action"])': spacing(18),
        },
        [mira]: {
          base: space[2],
          ':has([data-slot="alert-action"])': spacing(18),
        },
        [luma]: {
          base: space[4],
          ':has([data-slot="alert-action"])': spacing(18),
        },
        [rhea]: {
          base: space[4],
          ':has([data-slot="alert-action"])': spacing(18),
        },
        [sera]: {
          base: space[4],
          ':has([data-slot="alert-action"])': spacing(18),
        },
      },
      paddingBlock: {
        base: space[2],
        [vega]: space[3],
        [maia]: space[3],
        [mira]: spacing(1.5),
        [luma]: space[3],
        [rhea]: space[3],
        [sera]: space[3],
      },
      textAlign: "start",
      fontSize: { base: fontSize.sm, [lyra]: fontSize.xs, [mira]: fontSize.xs },
      lineHeight: {
        base: lineHeight.sm,
        [lyra]: lineHeight.xs,
        [mira]: leading.relaxed,
      },
      [select.child("svg")]: {
        gridRow: "span 2 / span 2",
        translate: { base: `0 ${space["0.5"]}`, [lyra]: "0" },
        color: "currentColor",
        width: { base: space[4], [mira]: spacing(3.5) },
        height: { base: space[4], [mira]: spacing(3.5) },
      },
      "::after": {
        content: { [sera]: '""' },
        position: "absolute",
        insetBlock: "-1px",
        insetInlineStart: "-1px",
        width: spacing(0.5),
      },
    },
    variants: {
      variant: {
        default: {
          backgroundColor: theme.card,
          color: theme.cardForeground,
          "::after": { backgroundColor: theme.foreground },
        },
        destructive: {
          backgroundColor: theme.card,
          color: theme.destructive,
          "::after": { backgroundColor: theme.destructive },
        },
      },
    },
    defaultVariants: { variant: "default" },
  }),

  title: css({
    gridColumnStart: { [alertScope.parent(WITH_ICON)]: 2 },
    fontWeight: { base: fontWeight.medium, [sera]: fontWeight.semibold },
    fontSize: { [sera]: fontSize.sm },
    lineHeight: { [sera]: lineHeight.sm },
    ...links,
  }),

  description: css({
    color: {
      base: theme.mutedForeground,
      [alertScope.parent('[data-variant="destructive"]')]: alpha.destructive90,
    },
    fontSize: { base: fontSize.sm, [lyra]: fontSize.xs, [mira]: fontSize.xs },
    lineHeight: {
      base: lineHeight.sm,
      [lyra]: leading.relaxed,
      [mira]: leading.relaxed,
    },
    textWrap: { base: "balance", [breakpoint.md]: "pretty" },
    [select.descendant("p:not(:last-child)")]: {
      marginBottom: { base: space[4], [lyra]: space[2] },
    },
    ...links,
  }),

  action: css({
    position: "absolute",
    top: {
      base: space[2],
      [vega]: spacing(2.5),
      [lyra]: spacing(1.25),
      [maia]: spacing(2.5),
      [mira]: spacing(1.5),
      [luma]: spacing(2.5),
      [rhea]: spacing(2.5),
      [sera]: spacing(2.5),
    },
    insetInlineEnd: {
      base: space[2],
      [vega]: space[3],
      [lyra]: spacing(1.25),
      [maia]: space[3],
      [luma]: space[3],
      [rhea]: space[3],
      [sera]: space[3],
    },
  }),
}
