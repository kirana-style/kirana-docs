"use client"

import * as React from "react"
import { Select as SelectPrimitive } from "@kirana-ui/react/select"
import { props as styleProps } from "@kirana-style/core"

import type { Sx } from "@/lib/kirana/sx"
import {
  menuCheckableRowPadding,
  menuIndicator,
  menuLabel,
  menuPositioner,
  menuRowBase,
  menuSeparator,
  menuSurface,
} from "./menu.styles"
import { popupMotion } from "./overlay.styles"
import { select } from "./select.styles"
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from "lucide-react"

type RootProps<Value> = React.ComponentProps<typeof SelectPrimitive.Root<Value>>
type ChangeDetails = Parameters<
  NonNullable<RootProps<unknown>["onValueChange"]>
>[1]

function textOf(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean")
    return ""
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(textOf).join("")
  if (React.isValidElement<{ children?: React.ReactNode | undefined }>(node))
    return textOf(node.props.children)
  return ""
}

function labelOf(value: unknown): string {
  return typeof value === "object" && value !== null && "label" in value
    ? textOf((value as { label: React.ReactNode }).label)
    : String(value)
}

const Labels = React.createContext<{
  byValue: Map<unknown, React.ReactNode> | null
  placeholder: React.ReactNode
}>({ byValue: null, placeholder: undefined })

type BaseItems =
  | readonly { label: React.ReactNode; value: unknown }[]
  | Record<string, React.ReactNode>

function Select<Value, Multiple extends boolean | undefined = false>({
  items,
  multiple,
  value,
  defaultValue,
  onValueChange,
  itemToStringValue,
  itemToStringLabel,
  ...props
}: Omit<
  RootProps<Value>,
  | "items"
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "multiple"
  | "values"
  | "defaultValues"
  | "onValuesChange"
  | "itemToStringValue"
  | "itemToStringLabel"
> & {
  items?: BaseItems | undefined
  multiple?: Multiple | undefined
  value?: (Multiple extends true ? Value[] : Value | null) | undefined
  defaultValue?: (Multiple extends true ? Value[] : Value | null) | undefined
  onValueChange?:
    | ((
        value: Multiple extends true ? Value[] : Value,
        details: ChangeDetails
      ) => void)
    | undefined
  itemToStringValue?: ((item: Value) => string) | undefined
  itemToStringLabel?: ((item: Value) => string) | undefined
}) {
  const list = items
    ? Array.isArray(items)
      ? (items as { label: React.ReactNode; value: unknown }[])
      : Object.entries(items as Record<string, React.ReactNode>).map(
          ([key, label]) => ({ value: key, label })
        )
    : undefined
  const empty = list?.find((item) => item.value === null)
  const rich = list?.some((item) => typeof item.label === "object")
  const labels = React.useMemo(
    () => ({
      byValue: rich
        ? new Map(list!.map((item) => [item.value, item.label]))
        : null,
      placeholder: empty?.label,
    }),
    [list, rich, empty]
  )
  const change = onValueChange as
    | ((value: unknown, details: ChangeDetails) => void)
    | undefined
  return (
    <Labels value={labels}>
      <SelectPrimitive.Root<Value, boolean>
        multiple={multiple}
        value={value as Value | Value[] | null | undefined}
        defaultValue={defaultValue as Value | Value[] | null | undefined}
        onValueChange={change}
        itemToStringValue={itemToStringValue}
        items={list
          ?.filter((item) => item.value !== null)
          .map((item) => ({
            value: item.value as Value,
            label: itemToStringLabel
              ? itemToStringLabel(item.value as Value)
              : textOf(item.label),
          }))}
        {...props}
      />
    </Labels>
  )
}

function SelectGroup({
  sx,
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.Group>, "className"> & {
  sx?: Sx | undefined
}) {
  return (
    <SelectPrimitive.Group
      data-slot="select-group"
      {...props}
      {...styleProps(select.group, sx)}
    />
  )
}

function SelectValue({
  sx,
  children,
  placeholder,
  ...props
}: Omit<
  React.ComponentProps<typeof SelectPrimitive.Value>,
  "className" | "children" | "placeholder"
> & {
  placeholder?: React.ReactNode | undefined
  sx?: Sx | undefined
  children?: React.ReactNode | ((value: never) => React.ReactNode) | undefined
}) {
  const labels = React.use(Labels)
  const empty = placeholder ?? labels.placeholder
  const shown =
    children !== undefined
      ? children
      : (value: unknown, label: string | readonly string[] | undefined) =>
          value === null || value === undefined
            ? empty
            : Array.isArray(value)
              ? (label as readonly string[]).join(", ")
              : (labels.byValue?.get(value) ??
                (typeof value === "object" ? labelOf(value) : label))
  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      placeholder={empty}
      {...props}
      {...styleProps(select.value, sx)}
    >
      {shown as React.ComponentProps<typeof SelectPrimitive.Value>["children"]}
    </SelectPrimitive.Value>
  )
}

function SelectTrigger({
  sx,
  size = "default",
  children,
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.Trigger>, "className"> & {
  size?: "sm" | "default" | undefined
  sx?: Sx | undefined
}) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      {...props}
      {...styleProps(select.trigger, sx)}
    >
      {children}
      <ChevronDownIcon aria-hidden {...styleProps(select.triggerIcon)} />
    </SelectPrimitive.Trigger>
  )
}

function SelectContent({
  sx,
  children,
  side = "bottom",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  alignItemWithTrigger = true,
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.Popup>, "className"> &
  Pick<
    React.ComponentProps<typeof SelectPrimitive.Positioner>,
    "align" | "alignOffset" | "sideOffset" | "alignItemWithTrigger"
  > &
  Pick<React.ComponentProps<typeof SelectPrimitive.Positioner>, "side"> & {
    sx?: Sx | undefined
  }) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        alignItemWithTrigger={alignItemWithTrigger}
        {...styleProps(menuPositioner)}
      >
        <SelectPrimitive.Popup
          data-slot="select-content"
          data-align-trigger={alignItemWithTrigger}
          {...props}
          {...styleProps(
            popupMotion,
            menuSurface,
            select.content,
            select.popover,
            sx
          )}
        >
          <SelectScrollUpButton />
          <SelectPrimitive.List {...styleProps(select.list)}>
            {children}
          </SelectPrimitive.List>
          <SelectScrollDownButton />
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  )
}

function SelectLabel({
  sx,
  ...props
}: Omit<
  React.ComponentProps<typeof SelectPrimitive.GroupLabel>,
  "className"
> & {
  sx?: Sx | undefined
}) {
  return (
    <SelectPrimitive.GroupLabel
      data-slot="select-label"
      {...props}
      {...styleProps(menuLabel, select.label, sx)}
    />
  )
}

function SelectItem({
  sx,
  children,
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.Item>, "className"> & {
  sx?: Sx | undefined
}) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      {...props}
      {...styleProps(menuRowBase, menuCheckableRowPadding, select.item, sx)}
    >
      <SelectPrimitive.ItemText {...styleProps(select.itemText)}>
        {children}
      </SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator
        render={<span sx={[menuIndicator, select.indicator]} />}
      >
        <CheckIcon />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  )
}

function SelectSeparator({
  sx,
  ...props
}: Omit<React.ComponentProps<typeof SelectPrimitive.Separator>, "className"> & {
  sx?: Sx | undefined
}) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      {...props}
      {...styleProps([menuSeparator, select.separator], sx)}
    />
  )
}

function SelectScrollUpButton({
  sx,
  ...props
}: Omit<
  React.ComponentProps<typeof SelectPrimitive.ScrollUpArrow>,
  "className"
> & {
  sx?: Sx | undefined
}) {
  return (
    <SelectPrimitive.ScrollUpArrow
      data-slot="select-scroll-up-button"
      {...props}
      {...styleProps(select.scrollButton, select.scrollUp, sx)}
    >
      <ChevronUpIcon />
    </SelectPrimitive.ScrollUpArrow>
  )
}

function SelectScrollDownButton({
  sx,
  ...props
}: Omit<
  React.ComponentProps<typeof SelectPrimitive.ScrollDownArrow>,
  "className"
> & {
  sx?: Sx | undefined
}) {
  return (
    <SelectPrimitive.ScrollDownArrow
      data-slot="select-scroll-down-button"
      {...props}
      {...styleProps(select.scrollButton, select.scrollDown, sx)}
    >
      <ChevronDownIcon />
    </SelectPrimitive.ScrollDownArrow>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
