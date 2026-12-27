/**
 * The colour mode as an icon button, the sun or the moon the page shows, that opens Light, Dark
 * and System: a bar's control. The mode, its cookie and the key that steps it are the behaviour
 * package's; this file is the markup and the styles.
 */
import { useTheme, useThemeHotkey } from "@kirana-docs/react/theme"
import type { ThemeMode } from "@kirana-docs/react/theme"
import { props as styleProps } from "@kirana-style/core"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import { themeMenu } from "./theme-toggle.styles"

const MODES: Record<ThemeMode, string> = {
  system: "System",
  light: "Light",
  dark: "Dark",
}

export function ThemeMenu({
  hotkey = true,
  label = "Theme",
  modes = MODES,
}: {
  /** Whether `D` steps the mode: for one control on a page. */
  hotkey?: boolean
  /** The control's name, and the menu's heading. */
  label?: string
  /** Each mode's name. */
  modes?: Record<ThemeMode, string>
}) {
  const { mode, setMode } = useTheme()
  useThemeHotkey(hotkey)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={label}
            title={label}
            aria-keyshortcuts={hotkey ? "D" : undefined}
            sx={themeMenu.trigger}
          />
        }
      >
        <IconPlaceholder
          lucide="SunIcon"
          tabler="IconSun"
          hugeicons="Sun03Icon"
          phosphor="SunIcon"
          remixicon="RiSunLine"
          aria-hidden="true"
          {...styleProps(themeMenu.icon, themeMenu.sun)}
        />
        <IconPlaceholder
          lucide="MoonIcon"
          tabler="IconMoon"
          hugeicons="MoonIcon"
          phosphor="MoonIcon"
          remixicon="RiMoonLine"
          aria-hidden="true"
          {...styleProps(themeMenu.icon, themeMenu.moon)}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sx={themeMenu.menu}>
        {/* The label is inside its group: outside one, the menu stops when it opens. */}
        <DropdownMenuRadioGroup
          value={mode}
          onValueChange={(value) => setMode(value as ThemeMode)}
        >
          <DropdownMenuLabel>{label}</DropdownMenuLabel>
          <DropdownMenuRadioItem value="light" sx={themeMenu.item}>
            <IconPlaceholder
              lucide="SunIcon"
              tabler="IconSun"
              hugeicons="Sun03Icon"
              phosphor="SunIcon"
              remixicon="RiSunLine"
              aria-hidden="true"
              {...styleProps(themeMenu.icon)}
            />
            {modes.light}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark" sx={themeMenu.item}>
            <IconPlaceholder
              lucide="MoonIcon"
              tabler="IconMoon"
              hugeicons="MoonIcon"
              phosphor="MoonIcon"
              remixicon="RiMoonLine"
              aria-hidden="true"
              {...styleProps(themeMenu.icon)}
            />
            {modes.dark}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system" sx={themeMenu.item}>
            <IconPlaceholder
              lucide="MonitorIcon"
              tabler="IconDeviceDesktop"
              hugeicons="ComputerIcon"
              phosphor="MonitorIcon"
              remixicon="RiComputerLine"
              aria-hidden="true"
              {...styleProps(themeMenu.icon)}
            />
            {modes.system}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
