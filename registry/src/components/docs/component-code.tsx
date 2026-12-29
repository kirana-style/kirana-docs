/**
 * `<!-- ::component-code name="button" combinations="react/base,vue/ark" -->`: the files a
 * project gets when it installs an item, a tab each, for the reader's framework and base and the
 * page's style. They are read from the registry's own document once the embed is on the page,
 * so the docs never carry a copy that has gone stale.
 */
import { useState } from "react"
import type { Directives } from "@kirana-docs/react/document"
import { useComponentCode } from "@kirana-docs/react/registry-item"
import { revealTab } from "@kirana-docs/react/tabs"
import type { Sx } from "@kirana-style/core"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { CodeBlock } from "./code-block"
import { componentCode } from "./component-code.styles"
import { CombinationPicker } from "./preview"

/** The embed's words, for a site in another language. */
const WORDS = {
  picker: "Framework and base",
  /** The row of files' name, for a screen reader. */
  files: "Files",
  loading: (name: string) => `Loading the code for ${name}`,
  failed: (name: string) => `The code for ${name} could not be loaded.`,
  empty: (name: string) => `${name} has no files for this framework and base.`,
  missing: (name: string | undefined) =>
    name
      ? `No code for ${name}: the site serves no registry items.`
      : "No code: the embed names no item.",
}
type Words = Partial<typeof WORDS>

export function ComponentCode({
  name,
  combinations,
  folders,
  words,
  sx,
  listSx,
  tabSx,
}: {
  /** The item's name, as the registry has it. */
  name?: string
  /** The combinations the item has, by id and comma-separated: the picker's choices. */
  combinations?: string
  /** Where each type of file is written in a project, where a site's projects differ. */
  folders?: Readonly<Record<string, string>>
  /** The embed's words, each in place of the default's. */
  words?: Words
  sx?: Sx
  /** The row of files, and a file's tab. */
  listSx?: Sx
  tabSx?: Sx
}) {
  const { state, files, available, current, choose } = useComponentCode(
    name,
    combinations,
    folders
  )
  const [chosen, setChosen] = useState<string>()
  const said = { ...WORDS, ...words }
  if (!name || state === "none")
    return <p sx={[componentCode.said, sx]}>{said.missing(name)}</p>
  if (state === "failed")
    return <p sx={[componentCode.said, sx]}>{said.failed(name)}</p>
  if (state === "loading")
    return (
      <p role="status" sx={[componentCode.said, sx]}>
        {said.loading(name)}
      </p>
    )

  // The file a reader opened, while the combination shown still has it.
  const open = files.find((file) => file.file === chosen) ?? files[0]
  const picker = (
    <CombinationPicker
      available={available}
      current={current}
      onChoose={choose}
      label={said.picker}
      sx={componentCode.picker}
    />
  )
  if (!open)
    return (
      <div sx={[componentCode.root, sx]}>
        {picker}
        <p sx={componentCode.said}>{said.empty(name)}</p>
      </div>
    )
  if (files.length === 1)
    return (
      <div sx={[componentCode.root, sx]}>
        {picker}
        <CodeBlock
          html={open.html}
          source={open.source}
          lang={open.lang}
          file={open.file}
          sx={componentCode.block}
        />
      </div>
    )
  return (
    <div sx={[componentCode.root, sx]}>
      {picker}
      <Tabs value={open.file} onValueChange={(next) => setChosen(String(next))}>
        <TabsList
          variant="line"
          aria-label={said.files}
          sx={[componentCode.list, listSx]}
        >
          {files.map((file) => (
            <TabsTrigger
              key={file.file}
              value={file.file}
              sx={[componentCode.tab, tabSx]}
              onFocus={revealTab}
            >
              {file.file.split("/").pop()}
            </TabsTrigger>
          ))}
        </TabsList>
        {files.map((file) => (
          <TabsContent
            key={file.file}
            value={file.file}
            sx={componentCode.panel}
          >
            <CodeBlock
              html={file.html}
              source={file.source}
              lang={file.lang}
              file={file.file}
              sx={componentCode.block}
            />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}

/** The embed's directive, for `DocsDocument` beside the prose's. */
export const componentCodeDirectives: Directives = {
  "component-code": ComponentCode,
}
