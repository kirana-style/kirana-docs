/**
 * The site's colour mode: the styles `<html>` wears in each mode, and the control that changes
 * it. The cookie that keeps a reader's choice is named in `site.ts`.
 */
import { css, relation } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"
import { useTheme } from "@kirana-docs/react/theme"
import type { ThemeMode } from "@kirana-docs/react/theme"

import { tone } from "@/theme/tokens.ts"

/** The mode `<html>` shows (`data-mode`), readable by anything under it. */
export const scheme = relation("scheme")

/**
 * `system` follows the reader's system with no script; `light` and `dark` pin it. Every colour is
 * a `light-dark()` pair, so the scheme is all a mode has to say.
 */
export const schemes = {
  system: css({ colorScheme: "light dark" }),
  light: css({ colorScheme: "light" }),
  dark: css({ colorScheme: "dark" }),
} satisfies Record<ThemeMode, unknown>

const styles = {
  // The footer's own type (it is set there), a finger's height, and the mode in ink.
  toggle: css({
    display: "inline-flex",
    alignItems: "center",
    gap: "0.75em",
    minHeight: "2.75rem",
    padding: 0,
    borderWidth: 0,
    backgroundColor: "transparent",
    fontFamily: "inherit",
    fontSize: "inherit",
    fontWeight: "inherit",
    lineHeight: "inherit",
    letterSpacing: "inherit",
    textTransform: "inherit",
    color: { base: tone.quiet, ":hover": tone.ink },
    cursor: "pointer",
    borderRadius: "4px",
    outlineStyle: { base: "none", ":focus-visible": "solid" },
    outlineWidth: "2px",
    outlineColor: tone.blue,
    outlineOffset: "4px",
  }),
  // One name per mode; the one `<html data-mode>` names shows. The saved mode is on `<html>`
  // before the first paint and in React's state only once the page's scripts run, so the name is
  // chosen in CSS and a saved Dark never reads System first.
  mode: css({ display: "none", color: tone.ink }),
  system: css({
    display: { [scheme.within('[data-mode="system"]')]: "inline" },
  }),
  light: css({
    display: { [scheme.within('[data-mode="light"]')]: "inline" },
  }),
  dark: css({
    display: { [scheme.within('[data-mode="dark"]')]: "inline" },
  }),
}

const MODES = [
  { mode: "system", label: "System", sx: styles.system },
  { mode: "light", label: "Light", sx: styles.light },
  { mode: "dark", label: "Dark", sx: styles.dark },
] satisfies { mode: ThemeMode; label: string; sx: Sx }[]

/** One button that steps through System, Light and Dark, saying which the page is in. */
export function ModeToggle({ sx }: { sx?: Sx }) {
  const { cycleMode } = useTheme()
  return (
    <button type="button" onClick={cycleMode} sx={[styles.toggle, sx]}>
      Theme
      {MODES.map(({ mode, label, sx: shown }) => (
        <span key={mode} sx={[styles.mode, shown]}>
          {label}
        </span>
      ))}
    </button>
  )
}
