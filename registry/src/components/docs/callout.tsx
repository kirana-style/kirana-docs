/**
 * A callout, as `> [!NOTE] Title` writes it: the site's own alert, as a note on the page, with a
 * drawing for its kind. A warning that may cost something is in the alert's destructive colours.
 */
import { createContext } from "react"
import type { ReactNode } from "react"
import { css, props as styleProps } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { space } from "@/lib/kirana/scales"
import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

const styles = {
  callout: css({ marginBlockEnd: space[5] }),
  icon: css({ width: "1rem", height: "1rem" }),
}

/** Whether what is drawn is inside a callout, where a paragraph sits closer to the next. */
export const InCallout = createContext(false)

const icon = { "aria-hidden": true, ...styleProps(styles.icon) } as const

/** A kind's drawing: one for what to know, one for what helps, one for what to mind. */
function Mark({ kind }: { kind: string }) {
  if (kind === "tip")
    return (
      <IconPlaceholder
        lucide="CircleCheckIcon"
        tabler="IconCircleCheckFilled"
        hugeicons="CheckmarkCircle01Icon"
        phosphor="CheckCircleIcon"
        remixicon="RiCheckboxCircleFill"
        {...icon}
      />
    )
  if (kind === "important")
    return (
      <IconPlaceholder
        lucide="CircleAlertIcon"
        tabler="IconExclamationCircle"
        hugeicons="AlertCircleIcon"
        phosphor="WarningCircleIcon"
        remixicon="RiErrorWarningLine"
        {...icon}
      />
    )
  if (kind === "warning" || kind === "caution")
    return (
      <IconPlaceholder
        lucide="TriangleAlertIcon"
        tabler="IconAlertTriangle"
        hugeicons="Alert02Icon"
        phosphor="WarningIcon"
        remixicon="RiErrorWarningLine"
        {...icon}
      />
    )
  return (
    <IconPlaceholder
      lucide="InfoIcon"
      tabler="IconInfoCircle"
      hugeicons="AlertCircleIcon"
      phosphor="InfoIcon"
      remixicon="RiInformationLine"
      {...icon}
    />
  )
}

export function Callout({
  kind,
  title,
  children,
  sx,
}: {
  /** `note`, `tip`, `important`, `warning` or `caution`; any other is drawn as a note. */
  kind: string
  title?: ReactNode
  children?: ReactNode
  sx?: Sx
}) {
  return (
    // A note on the page, not an announcement: the alert's own role would read it out at once.
    <Alert
      role="note"
      variant={kind === "caution" ? "destructive" : "default"}
      sx={[styles.callout, sx]}
    >
      <Mark kind={kind} />
      {title ? <AlertTitle>{title}</AlertTitle> : null}
      <AlertDescription>
        <InCallout value>{children}</InCallout>
      </AlertDescription>
    </Alert>
  )
}
