import { css } from "@kirana-style/core"

import { orientation, when } from "@/lib/kirana/states"
import { theme } from "@/lib/kirana/tokens"

export const separator = css({
  display: "block",
  flexShrink: 0,
  borderWidth: 0,
  margin: 0,
  backgroundColor: theme.border,
  height: {
    ...when(orientation.horizontal, "1px"),
    ":is(hr)": "1px",
  },
  width: {
    ...when(orientation.horizontal, "100%"),
    ":is(hr)": "100%",
    ...when(orientation.vertical, "1px"),
  },
  alignSelf: { ...when(orientation.vertical, "stretch") },
})
