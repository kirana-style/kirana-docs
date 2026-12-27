"use client"

import * as React from "react"

import { Tooltip as TooltipPrimitive } from "@kirana-ui/react/tooltip"
import { props as styleProps } from "@kirana-style/core"

import type { Sx } from "@/lib/kirana/sx"
import { popupMotion } from "./overlay.styles"
import { tooltip } from "./tooltip.styles"

const Delays = React.createContext<{
  delay?: number | undefined
  closeDelay?: number | undefined
}>({})

function TooltipProvider({
  delay = 0,
  closeDelay,
  children,
}: {
  delay?: number | undefined
  closeDelay?: number | undefined
  children?: React.ReactNode | undefined
}) {
  return <Delays value={{ delay, closeDelay }}>{children}</Delays>
}

function Tooltip({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />
}

function TooltipTrigger({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  const delays = React.use(Delays)
  return (
    <TooltipPrimitive.Trigger
      data-slot="tooltip-trigger"
      delay={delays.delay}
      closeDelay={delays.closeDelay}
      {...props}
    />
  )
}

function TooltipContent({
  sx,
  side = "top",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  children,
  ...props
}: Omit<React.ComponentProps<typeof TooltipPrimitive.Popup>, "className"> &
  Pick<
    React.ComponentProps<typeof TooltipPrimitive.Positioner>,
    "align" | "alignOffset" | "side" | "sideOffset"
  > & { sx?: Sx | undefined }) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        {...styleProps(tooltip.positioner)}
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          {...props}
          {...styleProps(popupMotion, tooltip.content, sx)}
        >
          {children}
          <TooltipPrimitive.Arrow {...styleProps(tooltip.arrow)} />
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
