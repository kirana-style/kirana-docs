import { css } from "@kirana-style/core"

import { space } from "@/lib/kirana/scales"
import { theme } from "@/lib/kirana/tokens"

export const demoSource = {
  // What stands where the code would: that it is on the way, or why it is not there.
  said: css({
    marginBlockEnd: space[5],
    color: theme.mutedForeground,
  }),
}
