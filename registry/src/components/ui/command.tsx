"use client"

import * as React from "react"

import { Command as CommandPrimitive } from "@kirana-ui/react/command"
import { props as styleProps } from "@kirana-style/core"

import { useLabels } from "@/lib/kirana/labels-provider"
import type { Sx } from "@/lib/kirana/sx"
import { command } from "./command.styles"
import { visuallyHidden } from "./visually-hidden.styles"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./dialog"
import { InputGroup, InputGroupAddon } from "./input-group"
import { CheckIcon, SearchIcon } from "lucide-react"

type Props<P> = Omit<P, "className"> & { sx?: Sx | undefined }

type CommandContextValue = {
  setInputValue: (value: string | undefined) => void
  setInputChange: (change: ((search: string) => void) | undefined) => void
}

const CommandContext = React.createContext<CommandContextValue | null>(null)

function Command({
  shouldFilter = true,
  filter,
  label,
  inputValue,
  onInputValueChange,
  sx,
  ...props
}: Props<Omit<React.ComponentProps<typeof CommandPrimitive.Root>, "filter">> & {
  shouldFilter?: boolean | undefined
  filter?:
    | ((value: string, search: string, keywords?: string[]) => number)
    | undefined
  label?: string | undefined
}) {
  const inputChange = React.useRef<((search: string) => void) | undefined>(
    undefined
  )
  const [ownInputValue, setInputValue] = React.useState<string>()
  const context = React.useMemo<CommandContextValue>(
    () => ({
      setInputValue,
      setInputChange(change) {
        inputChange.current = change
      },
    }),
    []
  )
  return (
    <CommandContext.Provider value={context}>
      <CommandPrimitive.Root
        data-slot="command"
        cmdk-root=""
        aria-label={label}
        filter={
          !shouldFilter
            ? null
            : filter
              ? (text, query, keywords) =>
                  filter(text, query, [...keywords]) > 0
              : undefined
        }
        inputValue={ownInputValue ?? inputValue}
        onInputValueChange={(value, details) => {
          onInputValueChange?.(value, details)
          inputChange.current?.(value)
        }}
        {...props}
        {...styleProps(command.root, sx)}
      />
    </CommandContext.Provider>
  )
}

function CommandDialog({
  title,
  description,
  children,
  sx,
  showCloseButton = false,
  ...props
}: Omit<React.ComponentProps<typeof Dialog>, "children"> & {
  title?: string | undefined
  description?: string | undefined
  sx?: Sx | undefined
  showCloseButton?: boolean | undefined
  children: React.ReactNode
}) {
  const labels = useLabels("command")
  return (
    <Dialog {...props}>
      <DialogHeader sx={visuallyHidden}>
        <DialogTitle>{title ?? labels.title}</DialogTitle>
        <DialogDescription>
          {description ?? labels.description}
        </DialogDescription>
      </DialogHeader>
      <DialogContent
        sx={[command.dialog, sx]}
        showCloseButton={showCloseButton}
      >
        {children}
      </DialogContent>
    </Dialog>
  )
}

function CommandField({
  value,
  onValueChange,
  sx,
  ...props
}: Props<
  Omit<
    React.ComponentProps<typeof CommandPrimitive.Input>,
    "value" | "onChange" | "type"
  >
> & {
  value?: string | undefined
  onValueChange?: ((search: string) => void) | undefined
}) {
  const context = React.useContext(CommandContext)
  React.useLayoutEffect(() => {
    context?.setInputValue(value)
  }, [context, value])
  React.useLayoutEffect(() => {
    context?.setInputChange(onValueChange)
  })
  return (
    <CommandPrimitive.Input
      data-slot="command-input"
      cmdk-input=""
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      {...props}
      {...styleProps(command.input, sx)}
    />
  )
}

function CommandInput({
  sx,
  ...props
}: React.ComponentProps<typeof CommandField>) {
  return (
    <div data-slot="command-input-wrapper" sx={command.inputWrapper}>
      <InputGroup sx={command.inputGroup}>
        <CommandField {...props} sx={sx} />
        <InputGroupAddon>
          <SearchIcon {...styleProps(command.inputIcon)} />
        </InputGroupAddon>
      </InputGroup>
    </div>
  )
}

function CommandList({
  label,
  sx,
  children,
  ...props
}: Props<React.ComponentProps<typeof CommandPrimitive.List>> & {
  label?: string | undefined
}) {
  const labels = useLabels("command")
  return (
    <CommandPrimitive.List
      data-slot="command-list"
      cmdk-list=""
      aria-label={label ?? labels.list}
      {...props}
      {...styleProps(command.list, sx)}
    >
      <div cmdk-list-sizer="">{children}</div>
    </CommandPrimitive.List>
  )
}

function CommandEmpty({
  sx,
  ...props
}: Props<React.ComponentProps<typeof CommandPrimitive.Empty>>) {
  return (
    <CommandPrimitive.Empty
      data-slot="command-empty"
      cmdk-empty=""
      {...props}
      {...styleProps(command.empty, sx)}
    />
  )
}

function CommandGroup({
  heading,
  sx,
  children,
  ...props
}: Props<React.ComponentProps<typeof CommandPrimitive.Group>> & {
  heading?: React.ReactNode | undefined
}) {
  return (
    <CommandPrimitive.Group
      data-slot="command-group"
      cmdk-group=""
      {...props}
      {...styleProps(command.group, sx)}
    >
      {heading ? (
        <CommandPrimitive.GroupHeading cmdk-group-heading="">
          {heading}
        </CommandPrimitive.GroupHeading>
      ) : null}
      <div cmdk-group-items="">{children}</div>
    </CommandPrimitive.Group>
  )
}

function CommandSeparator({
  sx,
  ...props
}: Props<React.ComponentProps<typeof CommandPrimitive.Separator>>) {
  return (
    <CommandPrimitive.Separator
      data-slot="command-separator"
      cmdk-separator=""
      {...props}
      {...styleProps(command.separator, sx)}
    />
  )
}

function CommandItem({
  value,
  onSelect,
  sx,
  children,
  ...props
}: Props<
  Omit<
    React.ComponentProps<typeof CommandPrimitive.Item>,
    "value" | "label" | "onSelect"
  >
> & {
  value?: string | undefined
  onSelect?: ((value: string) => void) | undefined
}) {
  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      cmdk-item=""
      value={value}
      label={value}
      onSelect={onSelect ? (chosen) => onSelect(chosen) : undefined}
      {...props}
      {...styleProps(command.item, sx)}
    >
      {children}
      <CheckIcon {...styleProps(command.itemIndicator)} />
    </CommandPrimitive.Item>
  )
}

function CommandShortcut({
  sx,
  ...props
}: Omit<React.ComponentProps<"span">, "className"> & { sx?: Sx | undefined }) {
  return (
    <span data-slot="command-shortcut" {...props} sx={[command.shortcut, sx]} />
  )
}

export {
  Command,
  CommandDialog,
  CommandField,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
}
