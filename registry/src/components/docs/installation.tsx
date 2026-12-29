/**
 * `<!-- ::installation name="checkbox" combinations="react/base,react/aria" -->`: a component's
 * Installation section, for the reader's framework and base. Two tabs: the command that adds
 * the item, for each package manager, and the steps to add it by hand, read from the registry's
 * own documents when a reader opens them: the components it uses, the packages it needs, and
 * every file to copy, folded until opened. `name` may list several items: the command adds them
 * all, and the steps copy the first and add the others.
 *
 * What names a site is given here, as props: the command its items are added with (`command`;
 * without one the steps by hand are all there is), another way it offers under that (`more`),
 * the step that sets a project up (`setup`) and what that step installs (`provided`,
 * `skipPackage`), a used component's page (`pageOf`), and the site's own install block, where it
 * draws one (`Install`).
 */
import { useState } from "react"
import type { ComponentType, ReactNode } from "react"
import type { Combination } from "@kirana-docs/react/components"
import type { Directives } from "@kirana-docs/react/document"
import type { InstallRequest } from "@kirana-docs/react/package-manager"
import { useDocs } from "@kirana-docs/react/provider"
import { useInstallation } from "@kirana-docs/react/registry-item"
import type { Sx } from "@kirana-style/core"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { CodeBlock } from "./code-block"
import { InstallTabs } from "./install-tabs"
import { installation } from "./installation.styles"
import { CombinationPicker } from "./preview"

/** The section's words, for a site in another language. */
const WORDS = {
  /** The two tabs' name, for a screen reader. */
  ways: "How to install",
  command: "Command",
  manual: "Manual",
  picker: "Framework and base",
  uses: "Add the components it uses:",
  packages: "Install the following dependencies:",
  copy: "Copy and paste the following code into your project.",
  paths: "Update the import paths to match your project setup.",
  loading: (name: string) => `Loading the steps for ${name}`,
  failed: (name: string) => `The steps for ${name} could not be loaded.`,
  missing: (name: string | undefined) =>
    name
      ? `No steps for ${name}: the site serves no registry items.`
      : "No installation: the embed names no item.",
}
type Words = Partial<typeof WORDS>

/** One step: its number, its words, and what is done in it. */
function Step({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <li sx={installation.step}>
      <p sx={[installation.title, children ? null : installation.bare]}>
        <span sx={installation.disc} aria-hidden="true" />
        <span sx={installation.words}>{title}</span>
      </p>
      {children}
    </li>
  )
}

export function Installation({
  name,
  combinations,
  command,
  more,
  setup,
  provided,
  skipPackage,
  pageOf,
  folders,
  Install = InstallTabs,
  words,
  sx,
  listSx,
  tabSx,
}: {
  /** The item's name as the registry has it, or several separated by spaces. */
  name?: string
  /** The combinations the item has, by id and comma-separated: the picker's choices. */
  combinations?: string
  /** The command that adds the items named, for the Command tab. Without it: the steps alone. */
  command?: (names: readonly string[]) => InstallRequest
  /** Another way to add them that a site offers, drawn under the command. */
  more?: (context: {
    names: readonly string[]
    combination: Combination | undefined
  }) => ReactNode
  /** The first step by hand, where a project is set up before any item: its words, its command. */
  setup?: { title: ReactNode; request: InstallRequest }
  /** The registry's items that step installs: never a step of their own. */
  provided?: readonly string[]
  /** The packages that step installs: left out of the ones to install. */
  skipPackage?: (name: string) => boolean
  /** A used component's page, for its name to link to; no link without one. */
  pageOf?: (name: string) => string | undefined
  /** Where each type of file is written in a project, where a site's projects differ. */
  folders?: Readonly<Record<string, string>>
  /** The site's own block for a command, given what the command asks for. */
  Install?: ComponentType<InstallRequest & { sx?: Sx }>
  /** The section's words, each in place of the default's. */
  words?: Words
  sx?: Sx
  /** The row of the two ways, and each one's tab. */
  listSx?: Sx
  tabSx?: Sx
}) {
  const { Link } = useDocs()
  const [way, setWay] = useState("command")
  const manual = !command || way === "manual"
  const steps = useInstallation(name, combinations, {
    open: manual,
    ...(provided ? { provided } : {}),
    ...(skipPackage ? { skipPackage } : {}),
    ...(folders ? { folders } : {}),
  })
  const said = { ...WORDS, ...words }
  const first = steps.names[0]
  if (!first) return <p sx={[installation.said, sx]}>{said.missing(name)}</p>

  const byHand =
    steps.state === "none" ? (
      <p sx={installation.said}>{said.missing(first)}</p>
    ) : steps.state === "failed" ? (
      <p sx={installation.said}>{said.failed(first)}</p>
    ) : steps.state === "loading" ? (
      <p role="status" sx={installation.said}>
        {said.loading(first)}
      </p>
    ) : (
      <>
        <CombinationPicker
          available={steps.available}
          current={steps.current}
          onChoose={steps.choose}
          label={said.picker}
          sx={installation.picker}
        />
        <ol sx={installation.steps}>
          {setup ? (
            <Step title={setup.title}>
              <Install {...setup.request} sx={installation.block} />
            </Step>
          ) : null}
          {steps.uses.length > 0 ? (
            <Step
              title={
                <>
                  {said.uses}{" "}
                  {steps.uses.map((use, index) => {
                    const href = pageOf?.(use)
                    return (
                      <span key={use}>
                        {index > 0 ? ", " : null}
                        {href ? (
                          <Link href={href} sx={installation.link}>
                            {use}
                          </Link>
                        ) : (
                          use
                        )}
                      </span>
                    )
                  })}
                </>
              }
            />
          ) : null}
          {steps.packages.length > 0 ? (
            <Step title={said.packages}>
              <Install
                packages={steps.packages.join(" ")}
                sx={installation.block}
              />
            </Step>
          ) : null}
          <Step title={said.copy}>
            {steps.files.map((file) => (
              <CodeBlock
                key={file.file}
                html={file.html}
                source={file.source}
                lang={file.lang}
                file={file.file}
                collapsible
                sx={installation.block}
              />
            ))}
          </Step>
          <Step title={said.paths} />
        </ol>
      </>
    )

  if (!command) return <div sx={[installation.root, sx]}>{byHand}</div>
  return (
    <Tabs
      value={way}
      onValueChange={(next) => setWay(String(next))}
      sx={[installation.root, sx]}
    >
      <TabsList variant="line" aria-label={said.ways} sx={listSx}>
        <TabsTrigger value="command" sx={tabSx}>
          {said.command}
        </TabsTrigger>
        <TabsTrigger value="manual" sx={tabSx}>
          {said.manual}
        </TabsTrigger>
      </TabsList>
      <TabsContent value="command" sx={installation.panel}>
        <Install {...command(steps.names)} sx={installation.block} />
        {more ? (
          <div sx={installation.more}>
            {more({ names: steps.names, combination: steps.current })}
          </div>
        ) : null}
      </TabsContent>
      <TabsContent value="manual" sx={installation.panel}>
        {byHand}
      </TabsContent>
    </Tabs>
  )
}

/** The section's directive, for `DocsDocument` beside the prose's. */
export const installationDirectives: Directives = {
  installation: Installation,
}
