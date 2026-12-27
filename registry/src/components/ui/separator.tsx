"use client"

import type * as React from "react"

import { Separator as SeparatorPrimitive } from "@kirana-ui/react/separator"
import { props as styleProps } from "@kirana-style/core"

import type { Sx } from "@/lib/kirana/sx"
import { separator } from "./separator.styles"

function Separator({
  sx,
  orientation = "horizontal",
  ...props
}: Omit<React.ComponentProps<typeof SeparatorPrimitive>, "className"> & {
  sx?: Sx | undefined
}) {
  return (
    <SeparatorPrimitive
      data-slot="separator"
      orientation={orientation}
      {...props}
      {...styleProps(separator, sx)}
    />
  )
}

export { Separator }
