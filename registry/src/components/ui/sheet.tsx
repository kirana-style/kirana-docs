"use client"

import * as React from "react"

import { Dialog as SheetPrimitive } from "@kirana-ui/react/dialog"
import { props as styleProps } from "@kirana-style/core"

import { useLabels } from "@/lib/kirana/labels-provider"
import type { Sx } from "@/lib/kirana/sx"
import { sheet } from "./sheet.styles"
import { visuallyHidden } from "./visually-hidden.styles"
import { Button } from "./button"
import { XIcon } from "lucide-react"

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({
  sx,
  ...props
}: Omit<React.ComponentProps<typeof SheetPrimitive.Backdrop>, "className"> & {
  sx?: Sx | undefined
}) {
  return (
    <SheetPrimitive.Backdrop
      data-slot="sheet-overlay"
      {...props}
      {...styleProps(sheet.overlay, sx)}
    />
  )
}

function SheetContent({
  sx,
  children,
  side = "right",
  showCloseButton = true,
  closeLabel,
  ...props
}: Omit<React.ComponentProps<typeof SheetPrimitive.Popup>, "className"> & {
  side?: "top" | "right" | "bottom" | "left" | undefined
  showCloseButton?: boolean | undefined
  closeLabel?: string | undefined
  sx?: Sx | undefined
}) {
  const labels = useLabels("sheet")
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        data-side={side}
        {...props}
        {...styleProps(sheet.content, sheet.side[side], sx)}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close
            data-slot="sheet-close"
            render={<Button variant="ghost" size="icon-sm" sx={sheet.close} />}
          >
            <XIcon />
            <span sx={visuallyHidden}>{closeLabel ?? labels.close}</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </SheetPortal>
  )
}

type El = Omit<React.ComponentProps<"div">, "className"> & {
  sx?: Sx | undefined
}

function SheetHeader({ sx, ...props }: El) {
  return <div data-slot="sheet-header" {...props} sx={[sheet.header, sx]} />
}

function SheetFooter({ sx, ...props }: El) {
  return <div data-slot="sheet-footer" {...props} sx={[sheet.footer, sx]} />
}

function SheetTitle({
  sx,
  ...props
}: Omit<React.ComponentProps<typeof SheetPrimitive.Title>, "className"> & {
  sx?: Sx | undefined
}) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      {...props}
      {...styleProps(sheet.title, sx)}
    />
  )
}

function SheetDescription({
  sx,
  ...props
}: Omit<
  React.ComponentProps<typeof SheetPrimitive.Description>,
  "className"
> & {
  sx?: Sx | undefined
}) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      {...props}
      {...styleProps(sheet.description, sx)}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
