"use client"

import * as React from "react"

import { Dialog as DialogPrimitive } from "@kirana-ui/react/dialog"
import { props as styleProps } from "@kirana-style/core"

import { useLabels } from "@/lib/kirana/labels-provider"
import type { Sx } from "@/lib/kirana/sx"
import { dialog } from "./dialog.styles"
import { backdropMotion, modalMotion } from "./overlay.styles"
import { visuallyHidden } from "./visually-hidden.styles"
import { Button } from "./button"
import { XIcon } from "lucide-react"

function Dialog({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  sx,
  ...props
}: Omit<React.ComponentProps<typeof DialogPrimitive.Backdrop>, "className"> & {
  sx?: Sx | undefined
}) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      {...props}
      {...styleProps(backdropMotion, dialog.overlay, sx)}
    />
  )
}

function DialogContent({
  sx,
  children,
  showCloseButton = true,
  closeLabel,
  ...props
}: Omit<React.ComponentProps<typeof DialogPrimitive.Popup>, "className"> & {
  showCloseButton?: boolean | undefined
  closeLabel?: string | undefined
  sx?: Sx | undefined
}) {
  const labels = useLabels("dialog")
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        {...props}
        {...styleProps(modalMotion, dialog.content, sx)}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            render={<Button variant="ghost" size="icon-sm" sx={dialog.close} />}
          >
            <XIcon />
            <span sx={visuallyHidden}>{closeLabel ?? labels.close}</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Popup>
    </DialogPortal>
  )
}

type El = Omit<React.ComponentProps<"div">, "className"> & {
  sx?: Sx | undefined
}

function DialogHeader({ sx, ...props }: El) {
  return <div data-slot="dialog-header" {...props} sx={[dialog.header, sx]} />
}

function DialogFooter({
  sx,
  showCloseButton = false,
  closeLabel,
  children,
  ...props
}: El & {
  showCloseButton?: boolean | undefined
  closeLabel?: string | undefined
}) {
  const labels = useLabels("dialog")
  return (
    <div data-slot="dialog-footer" {...props} sx={[dialog.footer, sx]}>
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close render={<Button variant="outline" />}>
          {closeLabel ?? labels.close}
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

function DialogTitle({
  sx,
  ...props
}: Omit<React.ComponentProps<typeof DialogPrimitive.Title>, "className"> & {
  sx?: Sx | undefined
}) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      {...props}
      {...styleProps(dialog.title, sx)}
    />
  )
}

function DialogDescription({
  sx,
  ...props
}: Omit<
  React.ComponentProps<typeof DialogPrimitive.Description>,
  "className"
> & {
  sx?: Sx | undefined
}) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      {...props}
      {...styleProps(dialog.description, sx)}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
