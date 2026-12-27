"use client"

import type * as React from "react"

import { Tabs as TabsPrimitive } from "@kirana-ui/react/tabs"
import { props as styleProps } from "@kirana-style/core"

import type { Sx } from "@/lib/kirana/sx"
import { tabs } from "./tabs.styles"

function Tabs<Value = unknown>({
  sx,
  orientation = "horizontal",
  ...props
}: Omit<React.ComponentProps<typeof TabsPrimitive.Root<Value>>, "className"> & {
  sx?: Sx | undefined
}) {
  return (
    <TabsPrimitive.Root<Value>
      data-slot="tabs"
      data-orientation={orientation}
      orientation={orientation}
      {...props}
      {...styleProps(tabs.root, sx)}
    />
  )
}

function TabsList({
  sx,
  variant = "default",
  ...props
}: Omit<React.ComponentProps<typeof TabsPrimitive.List>, "className"> & {
  sx?: Sx | undefined
  variant?: "default" | "line" | undefined
}) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      {...props}
      {...styleProps(
        tabs.list,
        variant === "line" ? tabs.listLine : tabs.listDefault,
        sx
      )}
    />
  )
}

function TabsTrigger({
  sx,
  ...props
}: Omit<React.ComponentProps<typeof TabsPrimitive.Tab>, "className"> & {
  sx?: Sx | undefined
}) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      {...props}
      {...styleProps(tabs.trigger, sx)}
    />
  )
}

function TabsContent({
  sx,
  ...props
}: Omit<React.ComponentProps<typeof TabsPrimitive.Panel>, "className"> & {
  sx?: Sx | undefined
}) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      {...props}
      {...styleProps(tabs.content, sx)}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
