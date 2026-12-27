import { css } from "@kirana-style/core"

export const visuallyHidden = css({
  position: "absolute",
  width: "1px",
  height: "1px",
  maxWidth: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clipPath: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  borderWidth: 0,
})
