import { css } from "@kirana-style/core"

import {
  duration,
  fontFamily,
  fontSize,
  fontWeight,
  space,
} from "@/lib/kirana/scales"
import { alpha, font, radius, theme } from "@/lib/kirana/tokens"

const COARSE = "@media (pointer: coarse)"
const REDUCED = "@media (prefers-reduced-motion: reduce)"
const OPEN = ":is(details[open] > summary > *)"

/** A folder's mark, and the room a file keeps for one so that names stand under each other. */
const CHEVRON = "0.875rem"
const GAP = space["1.5"]
const INSET = space[2]

export const fileTree = {
  // Its corners are a row's and the room between them, so the two curves run side by side.
  root: css({
    marginBlock: space[6],
    padding: space[2],
    borderWidth: "1px",
    borderColor: theme.border,
    borderRadius: radius.xl,
    backgroundColor: theme.background,
    fontFamily: fontFamily.mono,
    fontSize: fontSize.sm,
    lineHeight: "1.25rem",
    color: theme.foreground,
  }),
  list: css({
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    listStyleType: "none",
  }),
  // What is in a folder, on a line down from the middle of its mark.
  branch: css({
    marginInlineStart: `calc(${INSET} + ${CHEVRON} / 2)`,
    paddingInlineStart: space[2],
    borderInlineStartWidth: "1px",
    borderInlineStartColor: theme.border,
  }),
  row: css({
    display: "flex",
    alignItems: "flex-start",
    gap: GAP,
    paddingBlock: space[1],
    paddingInline: INSET,
    borderRadius: radius.sm,
  }),
  leaf: css({
    paddingInlineStart: `calc(${INSET} + ${CHEVRON} + ${GAP})`,
  }),
  folder: css({
    // A finger's height on a touch screen, the name kept in its middle.
    minHeight: { [COARSE]: "2.75rem" },
    paddingBlock: { [COARSE]: space[3] },
    listStyleType: "none",
    cursor: "pointer",
    backgroundColor: { ":hover": alpha.muted50 },
    transitionProperty: "background-color",
    transitionDuration: duration[150],
  }),
  // The entry the text is about.
  marked: css({
    backgroundColor: { base: theme.muted, ":hover": theme.muted },
  }),
  chevron: css({
    flexShrink: 0,
    width: CHEVRON,
    height: CHEVRON,
    marginBlock: "0.1875rem",
    color: theme.mutedForeground,
    rotate: {
      base: "0deg",
      ":dir(rtl)": { base: "180deg", [OPEN]: "90deg" },
      [OPEN]: "90deg",
    },
    transitionProperty: "rotate",
    transitionDuration: { base: duration[150], [REDUCED]: "0s" },
  }),
  icon: css({
    flexShrink: 0,
    width: "1rem",
    height: "1rem",
    marginBlock: "0.125rem",
    color: theme.mutedForeground,
  }),
  // The name, then what is said of it: beside it, or under it where there is no room.
  text: css({
    flex: "1",
    minWidth: 0,
    display: "flex",
    flexWrap: "wrap",
    columnGap: space[4],
  }),
  name: css({
    maxWidth: "100%",
    fontWeight: { base: fontWeight.normal, ":is(strong)": fontWeight.semibold },
    overflowWrap: "anywhere",
  }),
  note: css({
    flex: "1 1 12rem",
    minWidth: 0,
    fontFamily: font.sans,
    color: theme.mutedForeground,
    overflowWrap: "break-word",
  }),
  // On the tinted row the quiet colour is too faint to read.
  noteMarked: css({ color: theme.foreground }),
  more: css({ color: theme.mutedForeground }),
}
