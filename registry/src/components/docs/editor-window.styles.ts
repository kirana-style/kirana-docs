import { css } from "@kirana-style/core"

import { fontFamily, space } from "@/lib/kirana/scales"
import { theme } from "@/lib/kirana/tokens"

export const editorWindow = {
  // The lines scroll sideways together, in the window's panel: the lines are counted here.
  pre: css({
    marginBlock: "0",
    width: "max-content",
    minWidth: "100%",
    paddingBlock: space[3],
    fontFamily: fontFamily.mono,
    fontSize: "0.8125rem",
    lineHeight: "1.75",
    tabSize: 2,
    counterReset: "editor-line",
  }),
  // A line is a row: its number, its code, then what the editor writes after it.
  line: css({
    display: "flex",
    alignItems: "baseline",
    paddingInlineEnd: space[4],
    whiteSpace: "pre",
    counterIncrement: "editor-line",
  }),
  // The number is drawn, not written: it is no part of the code a reader selects.
  number: css({
    flexShrink: 0,
    width: "3rem",
    paddingInlineEnd: space[4],
    textAlign: "end",
    color: theme.mutedForeground,
    userSelect: "none",
    "::before": { content: "counter(editor-line)" },
  }),
  // After the line, quieter than the code, and left out of what a reader selects.
  hint: css({
    flexShrink: 0,
    marginInlineStart: "2ch",
    color: theme.mutedForeground,
    fontStyle: "italic",
    userSelect: "none",
  }),
}
