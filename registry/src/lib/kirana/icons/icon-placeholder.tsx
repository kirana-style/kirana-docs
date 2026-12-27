import {
  createContext,
  createElement,
  useContext,
  useSyncExternalStore,
} from "react"
import type { ComponentProps, ReactNode } from "react"

import { DEFAULT_DESIGN_SYSTEM } from "@/lib/kirana/config"
import type { IconLibrary } from "@/lib/kirana/config"
import { iconDataVersion, resolveIcon, subscribeIconData } from "./data"
import type { IconNames } from "./data"

const IconLibraryContext = createContext<IconLibrary>(
  DEFAULT_DESIGN_SYSTEM.iconLibrary
)

export function IconLibraryProvider({
  library,
  children,
}: {
  library: IconLibrary
  children: ReactNode
}) {
  return (
    <IconLibraryContext.Provider value={library}>
      {children}
    </IconLibraryContext.Provider>
  )
}

const reactName = (name: string) =>
  name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())

const reactAttributes = (
  attributes: Readonly<Record<string, string | number>>
) =>
  Object.fromEntries(
    Object.entries(attributes).map(([key, value]) => [reactName(key), value])
  )

export type IconPlaceholderProps = IconNames & ComponentProps<"svg">

export function IconPlaceholder({
  lucide,
  hugeicons,
  tabler,
  phosphor,
  remixicon,
  ...props
}: IconPlaceholderProps) {
  const library = useContext(IconLibraryContext)
  useSyncExternalStore(subscribeIconData, iconDataVersion, () => 0)
  const resolved = resolveIcon(library, {
    lucide,
    hugeicons,
    tabler,
    phosphor,
    remixicon,
  })
  if (!resolved) return null
  return (
    <svg aria-hidden {...reactAttributes(resolved.svg)} {...props}>
      {resolved.nodes.map(([tag, attributes], index) =>
        createElement(tag, { key: index, ...reactAttributes(attributes) })
      )}
    </svg>
  )
}
