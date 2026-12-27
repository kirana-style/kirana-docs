import { css } from "@kirana-style/core"

import {
  breakpoint,
  fontSize,
  fontWeight,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { radius, theme } from "@/lib/kirana/tokens"

export const componentsList = {
  // Names in columns, read down the page: two on a phone, three from `md`, wider apart as the
  // page widens.
  grid: css({
    display: "grid",
    gridTemplateColumns: {
      base: "repeat(2, minmax(0, 1fr))",
      [breakpoint.md]: "repeat(3, minmax(0, 1fr))",
    },
    columnGap: {
      base: space[4],
      [breakpoint.md]: space[8],
      [breakpoint.lg]: space[16],
    },
    rowGap: { base: space[4], [breakpoint.lg]: space[6] },
    marginBlock: space[8],
    marginInline: "0",
    paddingInline: "0",
    listStyleType: "none",
  }),
  // The list's own gaps space the items: none of the margins a list gives them in prose.
  item: css({ minWidth: "0" }),
  // A finger's size on a phone, where the names are larger; a long name breaks in its column.
  link: css({
    display: "inline-flex",
    alignItems: "center",
    maxWidth: "100%",
    fontSize: { base: fontSize.lg, [breakpoint.md]: fontSize.base },
    lineHeight: { base: lineHeight.lg, [breakpoint.md]: lineHeight.base },
    fontWeight: fontWeight.medium,
    color: theme.foreground,
    textDecorationLine: { base: "none", ":hover": "underline" },
    textUnderlineOffset: "4px",
    overflowWrap: "anywhere",
  }),
  // A page that is new: a ring after its name, as the sidebar marks one.
  fresh: css({
    flexShrink: 0,
    width: space[2],
    height: space[2],
    marginInlineStart: space[2],
    borderRadius: radius.full,
    boxShadow: `inset 0 0 0 2px ${theme.primary}`,
  }),
}
