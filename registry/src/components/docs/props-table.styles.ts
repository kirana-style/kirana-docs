import { css } from "@kirana-style/core"

import {
  breakpoint,
  fontFamily,
  fontSize,
  fontWeight,
  lineHeight,
  space,
} from "@/lib/kirana/scales"
import { alpha, radius, theme } from "@/lib/kirana/tokens"

/** A prop's name beside what is said of it, from `sm` up; one above the other on a phone. */
const COLUMNS = "minmax(0, 14rem) minmax(0, 1fr)"

export const propsTable = {
  table: css({
    marginBlock: space[6],
    overflow: "hidden",
    borderWidth: "1px",
    borderColor: theme.border,
    borderRadius: radius.xl,
  }),
  // The columns' names. On a phone there are no columns, so none are named.
  head: css({
    display: { base: "none", [breakpoint.sm]: "grid" },
    gridTemplateColumns: COLUMNS,
    columnGap: space[4],
    paddingBlock: space[2],
    paddingInline: space[4],
    backgroundColor: alpha.muted50,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
    fontWeight: fontWeight.medium,
    color: theme.foreground,
  }),
  row: css({
    display: "grid",
    gridTemplateColumns: {
      base: "minmax(0, 1fr)",
      [breakpoint.sm]: COLUMNS,
    },
    columnGap: space[4],
    rowGap: space[1],
    paddingBlock: space[3],
    paddingInline: space[4],
    // A rule over every row but the table's first line, whichever that is.
    borderBlockStartWidth: { base: "1px", ":first-child": "0" },
    borderBlockStartColor: theme.border,
  }),
  // A long name or type breaks where it must: it has no spaces to break at.
  name: css({
    fontFamily: fontFamily.mono,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    color: theme.foreground,
    overflowWrap: "anywhere",
  }),
  about: css({
    display: "flex",
    flexDirection: "column",
    gap: space[1],
    minWidth: "0",
  }),
  type: css({
    fontFamily: fontFamily.mono,
    fontSize: fontSize.xs,
    lineHeight: lineHeight.sm,
    color: theme.mutedForeground,
    overflowWrap: "anywhere",
  }),
  fallback: css({
    marginInlineStart: space[2],
    paddingBlock: "1px",
    paddingInline: space[1],
    borderRadius: radius.sm,
    backgroundColor: alpha.muted50,
    color: theme.foreground,
    whiteSpace: "nowrap",
  }),
  description: css({
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: theme.foreground,
    overflowWrap: "break-word",
  }),
  code: css({
    paddingInline: space[1],
    borderRadius: radius.sm,
    backgroundColor: alpha.muted50,
    fontFamily: fontFamily.mono,
    fontSize: fontSize.xs,
    overflowWrap: "anywhere",
  }),
  // What could not be read, said where the table is.
  problem: css({
    marginBlock: space[6],
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: theme.destructive,
  }),
  // Under the problem, the rows that could be read keep their own space.
  afterProblem: css({ marginBlockStart: `calc(${space[4]} - ${space[6]})` }),
}
