/**
 * Your theme: this project's own colours, fonts, text size and corners, over the design its
 * preset chose (`kirana.config.ts`). It is yours to edit: `kirana-style ui init` wrote it once, and
 * no command writes it again, so `ui add`, `ui update` and `ui preset` leave it as it is. Change the
 * design here, not in `lib/kirana`, which the registry owns and rewrites.
 *
 * Each is a Kirana theme of the design system's tokens. `lib/kirana/document.ts` puts them on
 * `<html>` beside the design's styles, where they outrank the design's own values, so the whole
 * page reads them, the popups drawn at its end too. Give a token a value to change it; a colour is
 * a light and dark pair. Keep the export's name: the document's styles import `brand`.
 * https://ui.kirana.style/docs/design-system/theming
 */
import { defineTheme } from "@kirana-style/core"

import { font, radiusBase, theme } from "@/lib/kirana/tokens"

/** The colours, by token: `primary`, `background`, `muted`, `border` … */
const colours = defineTheme(theme, {
  // primary: { light: "oklch(0.55 0.2 260)", dark: "oklch(0.72 0.15 260)" },
  // primaryForeground: "oklch(0.985 0 0)",
})

/**
 * The body's and the headings' families: headings follow `sans` unless the design names a heading
 * font or you set `heading`. A family of your own needs its font loaded too.
 *
 * `scale` multiplies every text size, the components' and the page's: 1 is the design's own.
 * A family that reads small beside Inter takes a little more: `"1.0625"` draws 14px text at
 * 14.875px.
 */
const fonts = defineTheme(font, {
  // sans: '"Source Sans 3 Variable", sans-serif',
  // heading: '"Source Serif 4 Variable", serif',
  // scale: "1.0625",
})

/** The radius every corner derives from. */
const corners = defineTheme(radiusBase, {
  // value: "0.75rem",
})

export const brand = [colours, fonts, corners]
