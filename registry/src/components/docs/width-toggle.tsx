/**
 * Whether a docs page drops its reading width and fills the column: a button that stays pressed
 * while it does. The choice, kept between visits and shared between tabs, is the behaviour
 * package's; this file is the markup and the styles.
 */
import { usePreference, widePreference } from "@kirana-docs/react/preferences"
import { props as styleProps } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"

import { Button } from "@/components/ui/button"
import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import { widthToggle } from "./width-toggle.styles"

export function WidthToggle({
  label = "Full width",
  sx,
}: {
  /** The control's name: what is on while it is pressed. */
  label?: string
  sx?: Sx
}) {
  const [wide, setWide] = usePreference(widePreference)

  return (
    <Button
      variant="outline"
      size="icon-sm"
      aria-pressed={wide}
      aria-label={label}
      title={label}
      onClick={() => setWide(!wide)}
      sx={[widthToggle.button, sx]}
    >
      <IconPlaceholder
        lucide="ArrowLeftRightIcon"
        tabler="IconArrowsLeftRight"
        hugeicons="ArrowDataTransferHorizontalIcon"
        phosphor="ArrowsLeftRightIcon"
        remixicon="RiArrowLeftRightLine"
        aria-hidden="true"
        {...styleProps(widthToggle.icon)}
      />
    </Button>
  )
}
