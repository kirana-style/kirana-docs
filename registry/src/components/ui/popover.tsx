"use client"

import * as React from "react"

import { Popover as PopoverPrimitive } from "@kirana-ui/react/popover"
import { props as styleProps } from "@kirana-style/core"

import type { Sx } from "@/lib/kirana/sx"
import { popupMotion } from "./overlay.styles"
import { popover } from "./popover.styles"

type Props<P> = Omit<P, "className"> & { sx?: Sx | undefined }

function Popover({
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Root>) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />
}

function PopoverTrigger({
  nativeButton,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Trigger> & {
  nativeButton?: boolean | undefined
}) {
  void nativeButton
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />
}

function PopoverContent({
  sx,
  align = "center",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  ...props
}: Props<React.ComponentProps<typeof PopoverPrimitive.Popup>> &
  Pick<
    React.ComponentProps<typeof PopoverPrimitive.Positioner>,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        {...styleProps(popover.positioner)}
      >
        <PopoverPrimitive.Popup
          data-slot="popover-content"
          {...props}
          {...styleProps(popupMotion, popover.content, sx)}
        />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  )
}

function PopoverHeader({
  sx,
  ...props
}: Omit<React.ComponentProps<"div">, "className"> & { sx?: Sx | undefined }) {
  return <div data-slot="popover-header" {...props} sx={[popover.header, sx]} />
}

function PopoverTitle({
  sx,
  ...props
}: Props<React.ComponentProps<typeof PopoverPrimitive.Title>>) {
  return (
    <PopoverPrimitive.Title
      data-slot="popover-title"
      {...props}
      {...styleProps(popover.title, sx)}
    />
  )
}

function PopoverDescription({
  sx,
  ...props
}: Props<React.ComponentProps<typeof PopoverPrimitive.Description>>) {
  return (
    <PopoverPrimitive.Description
      data-slot="popover-description"
      {...props}
      {...styleProps(popover.description, sx)}
    />
  )
}

export {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
}
