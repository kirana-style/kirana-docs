/**
 * `<!-- ::install packages="react" dev="vite" -->`: the command that installs a package, for
 * the reader's package manager, in a terminal's window under a row of the managers. `run` shows
 * how each one runs a package it has not installed, `exec` one the project has, `create` how it
 * scaffolds with a `create-` package, and `script` how it runs the project's own scripts; `run`
 * and `exec` take several commands separated by `;`. A tab says its manager's own name (Vite+ for
 * `vp`). The chosen manager is remembered, and every block on the site follows it. The commands are the engine's, which writes the same ones into
 * the page's Markdown.
 */
import type { ReactNode } from "react"
import type { Directives } from "@kirana-docs/react/document"
import {
  PACKAGE_MANAGERS,
  PACKAGE_MANAGER_NAMES,
  useInstall,
  usePackageManager,
} from "@kirana-docs/react/package-manager"
import type { PackageManager } from "@kirana-docs/react/package-manager"
import { revealTab } from "@kirana-docs/react/tabs"
import type { Sx } from "@kirana-style/core"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { CodeBlock } from "./code-block"
import { installTabs } from "./install-tabs.styles"

/** What a site says of the row of managers, and gives it. */
type ManagerRow = {
  /** The managers offered, in order: all of them, or fewer for a project that runs with one. */
  managers?: readonly PackageManager[]
  /** What a manager's tab says, in place of its own name ("Vite+" for `vp`). */
  names?: Partial<Record<PackageManager, string>>
  /** The row's name, for a screen reader. */
  label?: string
  /** A manager's logo, before its name. */
  mark?: (manager: PackageManager) => ReactNode
  sx?: Sx
  /** The row of tabs, a tab, and the name in it. */
  listSx?: Sx
  tabSx?: Sx
  nameSx?: Sx
}

/**
 * The managers as a row of tabs, the reader's one chosen and remembered, for an install block
 * and for anything else that writes a command for it: `children` is what the choice shows, a
 * `TabsContent` of the chosen manager.
 */
export function PackageManagerTabs({
  managers = PACKAGE_MANAGERS,
  names,
  label = "Package manager",
  mark,
  children,
  sx,
  listSx,
  tabSx,
  nameSx,
}: ManagerRow & {
  children?: ReactNode
}) {
  const [manager, choose] = usePackageManager(managers)
  return (
    <Tabs
      value={manager}
      onValueChange={(next) => choose(next as PackageManager)}
      sx={sx}
    >
      <TabsList
        variant="line"
        aria-label={label}
        sx={[installTabs.list, listSx]}
      >
        {managers.map((name) => (
          <TabsTrigger
            key={name}
            value={name}
            sx={[installTabs.tab, tabSx]}
            onFocus={revealTab}
          >
            {mark?.(name)}
            <span sx={nameSx}>
              {names?.[name] ?? PACKAGE_MANAGER_NAMES[name]}
            </span>
          </TabsTrigger>
        ))}
      </TabsList>
      {children}
    </Tabs>
  )
}

export function InstallTabs({
  packages = "",
  dev = "",
  run = "",
  exec = "",
  create = "",
  script = "",
  managers,
  sx,
  ...row
}: ManagerRow & {
  /** The packages to add, separated by spaces. */
  packages?: string
  /** The packages to add for development. */
  dev?: string
  /** Commands of a package the project has not installed, separated by `;`. */
  run?: string
  /** Commands of a package the project has, separated by `;`. */
  exec?: string
  /** A `create-` package's name without the prefix, and its arguments. */
  create?: string
  /** The project's own scripts, by name, separated by spaces. */
  script?: string
}) {
  const { manager, source, html } = useInstall(
    { packages, dev, run, exec, create, script },
    managers
  )
  return (
    <PackageManagerTabs
      {...row}
      {...(managers ? { managers } : {})}
      sx={[installTabs.root, sx]}
    >
      <TabsContent value={manager} sx={installTabs.panel}>
        <CodeBlock
          html={html}
          source={source}
          lang="bash"
          variant="terminal"
          sx={installTabs.block}
        />
      </TabsContent>
    </PackageManagerTabs>
  )
}

/** The install block's directive, for `DocsDocument` beside the prose's. */
export const installDirectives: Directives = { install: InstallTabs }
