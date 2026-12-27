/**
 * The docs frame: a bar kept at the top (the site's logo, the sections, the search and the site's
 * own actions), a sidebar beside the page from `lg` up that folds to a rail, and below that
 * width a menu that opens the sections and the pages in a sheet.
 *
 * Which tab a page is in and which sections it lists, whether the sidebar is folded and the key
 * that folds it, and how much of a banner is still on screen are the behaviour package's. This
 * file puts the frame's parts in their places, and is the one a site changes to move them.
 */
import { useState } from "react"
import type { ReactNode } from "react"
import type { NavItem } from "@kirana-docs/core/types"
import { useBannerOffset, useSidebarCollapse } from "@kirana-docs/react/layout"
import { groupsOf, sectionOf, tabFor } from "@kirana-docs/react/navigation"
import type { LinkedTab } from "@kirana-docs/react/navigation"
import { useDocs } from "@kirana-docs/react/provider"
import { props as styleProps } from "@kirana-style/core"
import type { Sx } from "@kirana-style/core"

import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { IconPlaceholder } from "@/lib/kirana/icons/icon-placeholder"

import { layout } from "./layout.styles"
import { Search } from "./search"
import { SectionSwitcher } from "./section-switcher"
import { SectionTabs } from "./section-tabs"
import { Sidebar } from "./sidebar"

const WORDS = {
  skip: "Skip to the page",
  menu: "Open the documentation menu",
  menuTitle: "Documentation",
  expand: "Expand the sidebar",
  collapse: "Collapse the sidebar",
}

function SidebarIcon() {
  return (
    <IconPlaceholder
      lucide="PanelLeftIcon"
      tabler="IconLayoutSidebar"
      hugeicons="SidebarLeftIcon"
      phosphor="SidebarIcon"
      remixicon="RiLayoutLeftLine"
      aria-hidden="true"
      {...styleProps(layout.icon)}
    />
  )
}

export function DocsLayout({
  current,
  tabs = [],
  logo,
  badge,
  actions,
  links,
  banner,
  sidebarHeader,
  sidebarFooter,
  tabMark,
  switcherMark,
  switcherSx,
  sheetSx,
  searchDialogSx,
  searchHeadingSx,
  pageIcon,
  labelSx,
  markSx,
  words,
  children,
  sx,
}: {
  /** The address of the page a reader is on, or the one its variants share. */
  current: string
  /** The docs' tabs, where it has any; without them the sidebar lists every section. */
  tabs?: readonly LinkedTab[]
  /** The site's logo, linked to wherever the site wants it to lead. */
  logo: ReactNode
  /** What the site is of, beside the logo: "Docs". */
  badge?: ReactNode
  /** The site's own controls at the bar's end: a theme menu, a link to its source. */
  actions?: ReactNode
  /** Links after the last tab, which lead out of the docs. */
  links?: readonly { label: string; href: string }[]
  /** A strip above the bar, which scrolls away: a notice. */
  banner?: ReactNode
  /** The site's own part above and under the sidebar's pages. */
  sidebarHeader?: ReactNode
  sidebarFooter?: ReactNode
  /** A tab's own mark before its name, in the bar. */
  tabMark?: (tab: LinkedTab) => ReactNode
  /** A tab's own mark in the sheet's switcher, and the switcher's and the sheet's own colours. */
  switcherMark?: (tab: LinkedTab) => ReactNode
  switcherSx?: Sx
  sheetSx?: Sx
  /** The search dialog's own look, and a group's name in it. */
  searchDialogSx?: Sx
  searchHeadingSx?: Sx
  /** A page's own mark before its title in the sidebar: a logo. */
  pageIcon?: (item: NavItem) => ReactNode
  /** A section's name in the sidebar, and the mark of the page a reader is on: a site's colours. */
  labelSx?: Sx
  markSx?: Sx
  /** The frame's words, each in place of the default's. */
  words?: Partial<typeof WORDS>
  children: ReactNode
  /** The frame itself: a site's colour for the tab a reader is in. */
  sx?: Sx
}) {
  const { nav, pages } = useDocs()
  const said = { ...WORDS, ...words }
  const [menu, setMenu] = useState(false)
  const { collapsed, toggle } = useSidebarCollapse()
  const { frame, banner: strip } = useBannerOffset<
    HTMLDivElement,
    HTMLDivElement
  >()
  const tab = tabFor(tabs, sectionOf(pages, current))
  const groups = tab ? groupsOf(nav, tab) : nav
  const folded = collapsed ? "" : undefined
  // What a site gives the search and the sidebar, in the bar's sheet as beside the page.
  const searching = {
    ...(searchDialogSx ? { dialogSx: searchDialogSx } : {}),
    ...(searchHeadingSx ? { headingSx: searchHeadingSx } : {}),
  }
  const looks = {
    ...(pageIcon ? { icon: pageIcon } : {}),
    ...(labelSx ? { labelSx } : {}),
    ...(markSx ? { markSx } : {}),
  }
  const fold = collapsed ? said.expand : said.collapse

  return (
    <div ref={frame} sx={[layout.frame, sx]}>
      <a href="#docs-content" sx={layout.skip}>
        {said.skip}
      </a>
      {banner ? <div ref={strip}>{banner}</div> : null}
      <header sx={layout.header}>
        <div sx={layout.brand} data-collapsed={folded}>
          {logo}
          {badge ? <span sx={layout.badge}>{badge}</span> : null}
        </div>
        {/* No landmark for sections where the docs have none. */}
        {tabs.length > 0 || links?.length ? (
          <div sx={layout.tabs}>
            <SectionTabs
              tabs={tabs}
              active={tab?.id}
              links={links ?? []}
              {...(tabMark ? { mark: tabMark } : {})}
            />
          </div>
        ) : null}
        {/* A wrapper takes the display: on the field itself it would replace the field's own. */}
        <div sx={layout.search}>
          <Search {...searching} />
        </div>
        <div sx={layout.actions}>
          {actions}
          <Search
            variant="icon"
            hotkey={false}
            sx={layout.searchIcon}
            {...searching}
          />
          <Sheet open={menu} onOpenChange={setMenu}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={said.menu}
                  title={said.menu}
                  sx={layout.menuButton}
                />
              }
            >
              <IconPlaceholder
                lucide="MenuIcon"
                tabler="IconMenu"
                hugeicons="Menu01Icon"
                phosphor="ListIcon"
                remixicon="RiMenuLine"
                aria-hidden="true"
                {...styleProps(layout.icon)}
              />
            </SheetTrigger>
            <SheetContent side="left" sx={[layout.sheet, sheetSx]}>
              <SheetTitle sx={layout.sheetTitle}>{said.menuTitle}</SheetTitle>
              {tabs.length > 0 ? (
                <div sx={layout.sheetSwitcher}>
                  <SectionSwitcher
                    tabs={tabs}
                    active={tab?.id}
                    onNavigate={() => setMenu(false)}
                    {...(switcherMark ? { mark: switcherMark } : {})}
                    {...(switcherSx ? { sx: switcherSx } : {})}
                  />
                </div>
              ) : null}
              {/* A page chosen closes the menu: by a press on its row, or by Enter in the filter. */}
              <div
                sx={layout.sheetSidebar}
                onClick={(event) => {
                  if ((event.target as Element).closest("a")) setMenu(false)
                }}
              >
                <Sidebar
                  current={current}
                  groups={groups}
                  filter
                  header={sidebarHeader}
                  footer={sidebarFooter}
                  onNavigate={() => setMenu(false)}
                  {...looks}
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>
      <div sx={layout.body} data-collapsed={folded}>
        <aside sx={layout.sidebar}>
          {collapsed ? (
            <div sx={layout.rail}>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={said.expand}
                title={`${said.expand} (Ctrl+B)`}
                aria-keyshortcuts="Control+B Meta+B"
                onClick={toggle}
              >
                <SidebarIcon />
              </Button>
            </div>
          ) : (
            // The search is in the bar, so the sidebar leads with its pages.
            <Sidebar
              current={current}
              groups={groups}
              header={sidebarHeader}
              footer={sidebarFooter}
              {...looks}
            />
          )}
          <button
            type="button"
            tabIndex={-1}
            sx={layout.edge}
            data-collapsed={folded}
            aria-label={fold}
            title={`${fold} (Ctrl+B)`}
            onClick={toggle}
          />
        </aside>
        <main id="docs-content" tabIndex={-1} sx={layout.main}>
          {children}
        </main>
      </div>
    </div>
  )
}
