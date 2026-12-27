import { css } from "@kirana-style/core"

import {
  breakpoint,
  duration,
  fontSize,
  fontWeight,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { alpha, radius, theme } from "@/lib/kirana/tokens"

const REDUCED = "@media (prefers-reduced-motion: reduce)"

export const pager = {
  // Two columns at every width: the page before at the line's start, the page after at its end.
  nav: css({
    display: "grid",
    gap: space[3],
    gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
  }),
  // A card that lifts under the pointer. Its corner is its tile's plus the space between them.
  // On a narrow screen it is its words alone, with a small arrow beside its label; the tile
  // comes from `sm` up, where there is room for it.
  link: css({
    display: "grid",
    gridTemplateColumns: {
      base: "minmax(0, 1fr)",
      [breakpoint.sm]: "auto minmax(0, 1fr)",
    },
    alignItems: "center",
    columnGap: space[4],
    borderRadius: `calc(${radius.md} + ${space[3]})`,
    backgroundColor: theme.background,
    boxShadow: {
      base: `inset 0 0 0 1px ${theme.border}`,
      ":hover": `inset 0 0 0 1px ${theme.ring}`,
    },
    padding: space[3],
    textDecorationLine: "none",
    translate: { base: "0 0", ":hover": "0 -2px" },
    transitionProperty: "translate, box-shadow",
    transitionDuration: { base: duration[200], [REDUCED]: "0s" },
  }),
  // The next page keeps the second column, alone there too, with its arrow at the line's end.
  next: css({
    gridColumn: "2",
    gridTemplateColumns: {
      base: "minmax(0, 1fr)",
      [breakpoint.sm]: "minmax(0, 1fr) auto",
    },
    textAlign: "end",
  }),
  // The way the link leads: an arrow on a quiet tile.
  tile: css({
    display: { base: "none", [breakpoint.sm]: "grid" },
    placeItems: "center",
    width: space[10],
    height: space[10],
    borderRadius: radius.md,
    backgroundColor: theme.muted,
    color: theme.mutedForeground,
  }),
  icon: css({
    width: "1rem",
    height: "1rem",
    rotate: { base: "0deg", ":dir(rtl)": "180deg" },
  }),
  copy: css({ display: "grid", gap: space[1], minWidth: 0 }),
  // The arrow beside the label, where the card has no tile.
  small: css({
    display: { base: "block", [breakpoint.sm]: "none" },
    flexShrink: 0,
    width: "0.75rem",
    height: "0.75rem",
    rotate: { base: "0deg", ":dir(rtl)": "180deg" },
  }),
  label: css({
    display: "flex",
    alignItems: "center",
    gap: space[1],
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    color: theme.mutedForeground,
  }),
  labelEnd: css({ justifyContent: "flex-end" }),
  title: css({
    fontSize: { base: fontSize.sm, [breakpoint.sm]: fontSize.base },
    lineHeight: { base: lineHeight.sm, [breakpoint.sm]: lineHeight.base },
    fontWeight: fontWeight.medium,
    letterSpacing: "-0.015em",
    color: theme.foreground,
    overflowWrap: "anywhere",
  }),
  arrows: css({ display: "flex", gap: space[2] }),
  // An icon button as Kirana UI's secondary one, a step smaller from `md` up, where a pointer
  // is the rule. Under it, the area a finger may press is 44 px either way.
  arrow: css({
    position: "relative",
    display: "inline-grid",
    placeItems: "center",
    width: { base: space[8], [breakpoint.md]: space[7] },
    height: { base: space[8], [breakpoint.md]: space[7] },
    borderRadius: radius.md,
    color: theme.secondaryForeground,
    backgroundColor: { base: theme.secondary, ":hover": alpha.secondary80 },
    transitionProperty: "background-color",
    transitionDuration: duration[150],
    "::after": {
      content: '""',
      position: "absolute",
      inset: { base: "-0.375rem", [breakpoint.md]: "0" },
    },
  }),
}
