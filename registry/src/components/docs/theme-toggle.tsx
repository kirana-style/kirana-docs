/**
 * The colour mode as one button that steps through System, Light and Dark and names the mode it
 * is in: a footer's control. The mode, its cookie and the key that steps it are the behaviour
 * package's; this file is the markup and the styles.
 */
import { useTheme, useThemeHotkey } from "@kirana-docs/react/theme"
import type { ThemeMode } from "@kirana-docs/react/theme"
import { props as styleProps } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"

import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { visuallyHidden } from "@/components/ui/visually-hidden.styles"
import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import { themeToggle } from "./theme-toggle.styles"

const MODES: Record<ThemeMode, string> = {
  system: "System",
  light: "Light",
  dark: "Dark",
}

export function ThemeToggle({
  hotkey = true,
  keycap = hotkey,
  label = "Theme",
  modes = MODES,
  sx,
}: {
  /** Whether `D` steps the mode: for one control on a page. */
  hotkey?: boolean
  /** Whether the key is shown: for a control whose key another part of the page listens for. */
  keycap?: boolean
  /** What the control changes, read out before the mode's name. */
  label?: string
  /** Each mode's name. */
  modes?: Record<ThemeMode, string>
  sx?: Sx
}) {
  const { cycleMode } = useTheme()
  useThemeHotkey(hotkey)

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={cycleMode}
      aria-keyshortcuts={hotkey || keycap ? "D" : undefined}
      sx={[themeToggle.button, sx]}
    >
      <span sx={visuallyHidden}>{label}</span>
      <span sx={[themeToggle.mode, themeToggle.system]}>
        <IconPlaceholder
          lucide="MonitorIcon"
          tabler="IconDeviceDesktop"
          hugeicons="ComputerIcon"
          phosphor="MonitorIcon"
          remixicon="RiComputerLine"
          aria-hidden="true"
          {...styleProps(themeToggle.icon)}
        />
        {modes.system}
      </span>
      <span sx={[themeToggle.mode, themeToggle.light]}>
        <IconPlaceholder
          lucide="SunIcon"
          tabler="IconSun"
          hugeicons="Sun03Icon"
          phosphor="SunIcon"
          remixicon="RiSunLine"
          aria-hidden="true"
          {...styleProps(themeToggle.icon)}
        />
        {modes.light}
      </span>
      <span sx={[themeToggle.mode, themeToggle.dark]}>
        <IconPlaceholder
          lucide="MoonIcon"
          tabler="IconMoon"
          hugeicons="MoonIcon"
          phosphor="MoonIcon"
          remixicon="RiMoonLine"
          aria-hidden="true"
          {...styleProps(themeToggle.icon)}
        />
        {modes.dark}
      </span>
      {keycap ? <Kbd aria-hidden="true">D</Kbd> : null}
    </Button>
  )
}
