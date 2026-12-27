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

/**
 * The managers as a row of tabs, the reader's one chosen and remembered, for an install block
 * and for anything else that writes a command for it: `children` is what the choice shows, a
 * `TabsContent` of the chosen manager.
 */
export function PackageManagerTabs({
  managers = PACKAGE_MANAGERS,
  names,
  label = "Package manager",
  children,
  sx,
}: {
  /** The managers offered, in order: all of them, or fewer for a project that runs with one. */
  managers?: readonly PackageManager[]
  /** What a manager's tab says, in place of its own name ("Vite+" for `vp`). */
  names?: Partial<Record<PackageManager, string>>
  /** The row's name, for a screen reader. */
  label?: string
  children?: ReactNode
  sx?: Sx
}) {
  const [manager, choose] = usePackageManager(managers)
  return (
    <Tabs
      value={manager}
      onValueChange={(next) => choose(next as PackageManager)}
      sx={sx}
    >
      <TabsList variant="line" aria-label={label} sx={installTabs.list}>
        {managers.map((name) => (
          <TabsTrigger
            key={name}
            value={name}
            sx={installTabs.tab}
            onFocus={revealTab}
          >
            {names?.[name] ?? PACKAGE_MANAGER_NAMES[name]}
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
  names,
  label,
  sx,
}: {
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
  managers?: readonly PackageManager[]
  names?: Partial<Record<PackageManager, string>>
  label?: string
  sx?: Sx
}) {
  const { manager, source, html } = useInstall(
    { packages, dev, run, exec, create, script },
    managers
  )
  return (
    <PackageManagerTabs
      {...(managers ? { managers } : {})}
      {...(names ? { names } : {})}
      {...(label ? { label } : {})}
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
