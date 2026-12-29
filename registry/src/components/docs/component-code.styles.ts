import { css } from "@kirana-style/core"

import { space } from "@/lib/kirana/scales"
import { theme } from "@/lib/kirana/tokens"

export const componentCode = {
  root: css({ marginBlockEnd: space[5] }),
  // The picker stands over the files, at its own width.
  picker: css({ marginBlockEnd: space[2] }),
  // More files than a phone is wide are swiped through, without a scrollbar. Scrolling one way
  // makes the other scroll too, and a pixel of it would move under the open file's line.
  list: css({
    maxWidth: "100%",
    // From its start: centred, a row wider than its room would hide its first tab for good.
    justifyContent: "flex-start",
    overflowX: "auto",
    overflowY: "hidden",
    scrollbarWidth: "none",
  }),
  tab: css({ flexShrink: 0 }),
  panel: css({ paddingBlockStart: space[3] }),
  // The block's own margin is the root's here.
  block: css({ marginBlockEnd: "0" }),
  // Said in place of the code: while it is read, and when it cannot be.
  said: css({ marginBlockEnd: space[5], color: theme.mutedForeground }),
}
