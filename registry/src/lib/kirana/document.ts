import { css, select } from "@kirana-style/core"

import { axes } from "./axes"
import { root } from "./root"
import { font, theme } from "./tokens"

const html = css({
  colorScheme: {
    base: "light dark",
    '[data-mode="light"]': "light",
    '[data-mode="dark"]': "dark",
  },
  backgroundColor: theme.background,
  color: theme.foreground,
  fontFamily: font.sans,
  [select.child("body")]: {
    backgroundColor: theme.background,
    color: theme.foreground,
    fontFamily: font.sans,
  },
})

export const htmlStyles = [html, root, axes.anchor]
