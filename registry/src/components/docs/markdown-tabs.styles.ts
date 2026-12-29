import { css } from "@kirana-style/core"

import { space } from "@/lib/kirana/scales"

export const markdownTabs = {
  // Under the last thing in the open panel, which has a margin of its own.
  root: css({ marginBlockEnd: space[3] }),
  // More tabs than a phone is wide are swiped through, without a scrollbar. Scrolling one way
  // makes the other scroll too, and a pixel of it would move under the open tab's line.
  list: css({
    maxWidth: "100%",
    // From its start: centred, a row wider than its room would hide its first tab for good.
    justifyContent: "flex-start",
    overflowX: "auto",
    overflowY: "hidden",
    scrollbarWidth: "none",
  }),
  tab: css({ flexShrink: 0 }),
  panel: css({ paddingBlockStart: space[5] }),
  // The picker takes the text's width, its mark at the far end.
  picker: css({ width: "100%", justifyContent: "space-between" }),
}
