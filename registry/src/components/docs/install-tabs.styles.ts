import { css } from "@kirana-style/core"

import { space } from "@/lib/kirana/scales"

export const installTabs = {
  root: css({ marginBlockEnd: space[5] }),
  // Six managers on a narrow phone are swiped through, without a scrollbar. Scrolling one way
  // makes the other scroll too, and a pixel of it would move under the chosen manager's line.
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
}
