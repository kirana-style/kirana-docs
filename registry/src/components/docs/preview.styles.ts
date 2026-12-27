import { css } from "@kirana-style/core"

import { fontSize, lineHeight, space } from "@/lib/kirana/scales"
import { radius, theme } from "@/lib/kirana/tokens"

export const preview = {
  // A browser's own margins round a figure are taken off.
  root: css({
    marginInline: "0",
    marginBlockStart: "0",
    marginBlockEnd: space[5],
  }),
  // The picker stands over the frame's start, at its own width.
  picker: css({ marginBlockEnd: space[2] }),
  // The item in a frame on the page's own ground: the framed page draws on it.
  box: css({
    overflow: "hidden",
    borderWidth: "1px",
    borderColor: theme.border,
    borderRadius: radius.xl,
    backgroundColor: theme.background,
  }),
  stage: css({ position: "relative" }),
  frame: css({
    position: "relative",
    display: "block",
    width: "100%",
    borderWidth: 0,
  }),
  // Said while the frame's page is on its way, behind the frame: the page covers it or it goes.
  loading: css({
    position: "absolute",
    inset: "0",
    display: "grid",
    placeItems: "center",
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: theme.mutedForeground,
  }),
  // A whole page of an item: laid out as on a desktop, 1600 px wide in a box of 4 to 2.5, and
  // cut at the box's end.
  blockStage: css({ aspectRatio: "4 / 2.5", overflow: "hidden" }),
  blockFrame: css({
    position: "absolute",
    insetBlock: "0",
    insetInlineStart: "0",
    width: "1600px",
    maxWidth: "none",
    height: "100%",
  }),
  // An item whose own breakpoints must read the window: the frame as wide as the window, its
  // middle in the box's middle, cut by the box.
  wideStage: css({ overflow: "hidden" }),
  wideFrame: css({
    position: "absolute",
    insetBlock: "0",
    left: "50%",
    width: "100vw",
    maxWidth: "none",
    height: "100%",
    translate: "-50% 0",
  }),
  caption: css({
    marginBlockStart: space[3],
    textAlign: "center",
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: theme.mutedForeground,
  }),
  missing: css({
    marginBlockEnd: space[5],
    color: theme.mutedForeground,
  }),
}
