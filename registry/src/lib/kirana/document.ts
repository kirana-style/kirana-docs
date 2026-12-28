import { css, select } from "@kirana-style/core"

import { axes } from "./axes"
import { brand } from "@/lib/brand"
import { font, fontSize, theme } from "./tokens"

const html = css({
  colorScheme: {
    base: "light dark",
    '[data-mode="light"]': "light",
    '[data-mode="dark"]': "dark",
  },
  backgroundColor: theme.background,
  color: theme.foreground,
  fontFamily: font.sans,
  [select.child("body")]: { fontSize: fontSize.base },
})

export const htmlStyles = [html, axes.anchor, brand]
