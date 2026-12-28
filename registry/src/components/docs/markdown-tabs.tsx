/**
 * `<!-- ::start:tabs -->` … `<!-- ::end:tabs -->`: each heading in the block is a tab, and what
 * follows it is its panel. Every panel stays in the page, hidden until its tab is opened, so
 * search and the page's Markdown read all of it. The open tab is in the address (`?tab=`).
 * `<!-- ::start:tabs kind="select" -->` draws one picker in place of the row of tabs, for a
 * choice made once for the page.
 *
 * In a component library's docs, a group whose headings are all the site's combinations (a
 * framework and base each, or several with commas between) follows the reader's: it opens the
 * tab that names theirs, and opening another chooses it for the whole site.
 */
import { createContext, use } from "react"
import type { ReactNode } from "react"
import { useFollowingTabs } from "@kirana-docs/react/components"
import type { Directives } from "@kirana-docs/react/document"
import { revealTab, useTabs } from "@kirana-docs/react/tabs"
import type { ContentTab } from "@kirana-docs/react/tabs"
import type { Sx } from "@kirana-style/core"
import type { MarkdownComponents } from "@tanstack/markdown/react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { markdownTabs } from "./markdown-tabs.styles"

/** The picker's open choice, for its panels; undefined in a row of tabs, which shows its own. */
const Picked = createContext<string | undefined>(undefined)

export function MarkdownTabs({
  tabs = [],
  kind,
  label = "Choose one",
  children,
  sx,
  listSx,
  tabSx,
}: {
  /** The block's headings, as the engine read them. */
  tabs?: readonly ContentTab[]
  /** `select` for one picker in place of the row of tabs. */
  kind?: string
  /** The picker's name, for a screen reader. */
  label?: string
  children?: ReactNode
  sx?: Sx
  /** The row of tabs, and a tab. */
  listSx?: Sx
  tabSx?: Sx
}) {
  const own = useTabs(tabs)
  // The reader's framework and base, where the group is one of those: else its own tab.
  const { value, choose } = useFollowingTabs(tabs) ?? own
  if (kind === "select")
    return (
      <div sx={[markdownTabs.root, sx]}>
        <Select
          items={tabs.map((tab) => ({ label: tab.name, value: tab.slug }))}
          value={value}
          onValueChange={(next) => choose(String(next))}
        >
          <SelectTrigger aria-label={label} sx={markdownTabs.picker}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {tabs.map((tab) => (
              <SelectItem key={tab.slug} value={tab.slug}>
                {tab.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Picked value={value}>{children}</Picked>
      </div>
    )
  return (
    <Tabs
      value={value}
      onValueChange={(next) => choose(String(next))}
      sx={[markdownTabs.root, sx]}
    >
      <TabsList variant="line" sx={[markdownTabs.list, listSx]}>
        {tabs.map((tab) => (
          <TabsTrigger
            key={tab.slug}
            value={tab.slug}
            sx={[markdownTabs.tab, tabSx]}
            onFocus={revealTab}
          >
            {tab.name}
          </TabsTrigger>
        ))}
      </TabsList>
      {children}
    </Tabs>
  )
}

/** One tab's content, as the engine wrote it: always in the page, shown when its tab is open. */
export function MarkdownTabPanel({
  "data-tab-slug": slug = "",
  children,
}: {
  "data-tab-slug"?: string
  children?: ReactNode
}) {
  const picked = use(Picked)
  if (picked !== undefined)
    return (
      <div hidden={slug !== picked} sx={markdownTabs.panel}>
        {children}
      </div>
    )
  return (
    <TabsContent value={slug} keepMounted sx={markdownTabs.panel}>
      {children}
    </TabsContent>
  )
}

/** The tabs' directive and their panel's tag, for `DocsDocument` beside the prose's. */
export const tabsDirectives: Directives = { tabs: MarkdownTabs }
export const tabsComponents: MarkdownComponents = {
  "md-tab-panel": MarkdownTabPanel,
}
