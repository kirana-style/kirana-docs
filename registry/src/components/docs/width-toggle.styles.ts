import { css } from "@kirana-style/core"

import { breakpoint } from "@/lib/kirana/scales"
import { theme } from "@/lib/kirana/tokens"

export const widthToggle = {
  // From `xl` up, where the column has room to give. Pressed, it wears the accent, so the state
  // is on screen.
  button: css({
    display: { base: "none", [breakpoint.xl]: "inline-flex" },
    backgroundColor: { '[aria-pressed="true"]': theme.accent },
    color: { '[aria-pressed="true"]': theme.accentForeground },
  }),
  icon: css({ width: "1rem", height: "1rem" }),
}
