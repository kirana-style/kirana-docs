# @kirana-docs/react

The behaviour of [Kirana Docs](https://github.com/kirana-style/kirana-docs) for React: the docs
provider and the hooks a docs frame is drawn on. It holds what has one right answer (which
heading a reader is at, what Enter opens in search, what a copied page is) and no styles and no
markup: a site draws its own frame with its own components and calls these.

```bash
npm install @kirana-docs/react
```

It asks its project for React 19 and `@kirana-style/core`, and for `@tanstack/react-start` only
where the TanStack Start entry is used. The frame that is drawn on it is installed as source from
the registry `@kirana-docs`, with `kirana-style ui add`.

Each module is an entry of its own, so a page loads only what it calls.

## The provider

An app renders it once, around its docs. Nothing here reads the router, the generated files or the
site's address from anywhere else.

```tsx
import { DocsProvider } from "@kirana-docs/react/provider"

;<DocsProvider
  value={{
    Link, // the router's link, taking `href` and `sx`
    navigate, // client-side navigation to a docs address, hash included
    nav: NAV, // the generated navigation
    pages: PAGES, // and pages
    search, // a query to ranked hits
    loadSearch, // optional: loads the search records when search first opens
    site: { url: "https://example.com", name: "Example" },
    editUrl: "https://github.com/you/site/edit/main", // optional: where a page's source is edited
  }}
>
  {children}
</DocsProvider>
```

`useDocs()` returns it, and stops with a message outside the provider.

## The hooks

| Entry              | Hook                                               | Gives                                                                                                                        |
| ------------------ | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `/headings`        | `useActiveHeading(headings, offset?)`              | the id of the heading the reader is at: the last one past a line near the top, and the page's last at its end                |
| `/headings`        | `useHeadingMark(active)`                           | a `list` and a `mark` ref: the mark moves to the active entry's middle, sliding only between entries                         |
| `/search`          | `useSearch(open)`                                  | the query, the hits grouped by section in rank order, the hit Enter opens, `choose`, `loading` and `failed`                  |
| `/search`          | `useSearchHotkey(toggle, enabled?)`                | ⌘K and Ctrl+K                                                                                                                |
| `/preferences`     | `usePreference(preference)`                        | a reader's choice kept in storage: off on the server, switched after hydration, shared between tabs                          |
| `/page-markdown`   | `usePageMarkdown(href)`                            | a page's Markdown twin: its address, `copy` (never another answer), and `copied` or `failed` for a moment                    |
| `/code`            | `useCopy(copiedFor?)`                              | a copy button's state: `copy(text)`, and `copied` or `failed` for a moment                                                   |
| `/code`            | `commandsOf`, `lineCount`, `longestLine`           | what a reader takes from a terminal block (its commands, not what they printed), and a block's measures                      |
| `/code`            | `markupLines`, `hintsByLine`                       | an editor block's markup cut into lines, and its hints by the line each is after                                             |
| `/code`            | `withoutRemoved(code, removed)`                    | what is copied from a block that shows a change: the code after it, without the lines it removes                             |
| `/source`          | `editHref(page, editUrl)`, `dayText(day, locale?)` | the address a page's source is edited at, and the day it last changed as a reader sees it                                    |
| `/lists`           | `useCards(children)`, `useFiles(children)`         | the ordinary list inside a block, read as cards or as a tree of files                                                        |
| `/details`         | `useDetailsTitle`, `useDetailsTarget`              | a folded block's title, which is its first line, and a `ref` that opens it for a link to something inside it                 |
| `/image-zoom`      | `useImageZoom()`                                   | a picture that opens larger in the browser's own dialog, where its file is larger than it is drawn                           |
| `/banner`          | `useBanner(id)`, `bannerScript(id)`                | whether a notice was dismissed, kept for good, and a script that keeps a dismissed one from showing before the page hydrates |
| `/package-manager` | `usePackageManager(managers?)`                     | the reader's package manager, kept, and followed by every block on the page and every tab                                    |
| `/package-manager` | `useInstall(request, managers?)`                   | an install block for that manager: its commands as the text to copy and as a terminal's markup                               |
| `/tabs`            | `useTabs(tabs, param?)`                            | which tab of a group is open, kept in the address (`?tab=`), each group of a page on its own                                 |
| `/tabs`            | `revealTab`                                        | for a tab's `onFocus`: brings it into view in a row that scrolls                                                             |
| `/navigation`      | `sectionOf`, `tabFor`, `groupsOf`, `filterNav`     | where a page is: its section, the tab that owns it, that tab's groups, and the pages a sidebar's filter finds                |
| `/navigation`      | `trailOf(nav, tabs, section)`                      | a page's breadcrumb: its tab, linked, then its section; a section named as its tab is said once                              |
| `/navigation`      | `sectionPages(nav, pages, section)`                | a section's pages in the sidebar's order, without its index, each with its description                                       |
| `/navigation`      | `matchParts(text, query)`                          | a title cut where a filter's words are in it, for a frame to mark                                                            |
| `/navigation`      | `useRowPlate(current)`                             | a plate behind the current page's row that slides under the pointer; `place` after a branch opens                            |
| `/navigation`      | `useTabPlate(active)`                              | a plate under the active tab that slides over from the tab it was under, with its own transition                             |
| `/navigation`      | `useBranch(branch, current)`                       | whether a branch of the sidebar is open: when it holds the page, and again when the reader navigates into it                 |
| `/navigation`      | `useScrollMemory(key)`                             | a `ref` that keeps a scroller where the reader left it on the page before                                                    |
| `/layout`          | `useSidebarCollapse(hotkey?)`                      | whether the sidebar is folded to a rail: kept, shared between tabs, toggled by Ctrl+B and ⌘B                                 |
| `/layout`          | `useBannerOffset()`                                | how much of a strip above a sticky bar is still on screen, written as `--docs-banner`                                        |
| `/theme`           | `ThemeProvider`, `useTheme`                        | the colour mode, kept in a cookie, shared between tabs, read again from the back-forward cache                               |
| `/theme`           | `useThemeHotkey(enabled?, key?)`                   | `D` steps the mode, unless the reader is typing, holds a modifier or keeps the key down                                      |
| `/theme`           | `modeScript`, `ThemeColorMeta`, `readThemeCookie`  | the saved mode on `<html>` before the first paint, and the browser chrome's colour per scheme                                |
| `/tanstack-start`  | `readThemeMode(cookie)`                            | the saved mode, read from the request on the server and from the page in the browser                                         |
| `/reference`       | `readProps`, `readAnatomy`, `readRest`             | a props table's rows and an anatomy's tree, read from a directive's attributes, with what could not be read said             |
| `/components`      | `ComponentDocsProvider`, `useComponentDocs`        | what only a component library's docs need: its frameworks and bases, and where a preview and its code are read               |
| `/components`      | `useCombination(only?)`                            | the reader's framework and base, one choice for the site, kept in storage and in a cookie a server reads                     |
| `/components`      | `usePreview(item, combinations?)`                  | an item's live preview: its address once the page has hydrated, and whether it has loaded                                    |
| `/components`      | `useVariants()`                                    | the bases a page is published for in the reader's framework, each with its address                                           |
| `/components`      | `useFollowingTabs(tabs)`                           | a group of tabs named after the site's combinations: open at the reader's, and choosing one chooses it for the site          |
| `/demo-code`       | `useDemoCode(item, combination?)`                  | a demo's code, read where the site serves it: its files, coloured in the browser, with loading and failure said              |
| `/registry-item`   | `useComponentCode`, `useInstallation`              | a registry item's document for the reader's framework and base: the files a project gets, and the steps to add them by hand  |
| `/matrix`          | `useComponentsMatrix(section?)`                    | where each component has a page: the rows, columns and cells for one framework, or for all                                   |

Search holds state and no keys. A frame gives `current` and `setCurrent` to its command menu
(Kirana Primitives' `Command`, whose input part moves the highlight and opens a hit) and calls
`choose` from an item:

```tsx
const search = useSearch(open)

<Command.Root
  filter={null}
  inputValue={search.query}
  onInputValueChange={search.setQuery}
  highlightedValue={search.current}
  onHighlightedValueChange={search.setCurrent}
>
  <Command.Input aria-label="Search" />
  <Command.List>
    {search.groups.map((group) => (
      <Command.Group key={group.label}>
        <Command.GroupHeading>{group.label}</Command.GroupHeading>
        {group.hits.map((hit) => (
          <Command.Item
            key={hit.record.id}
            value={hit.record.id}
            onSelect={() => search.choose(hit)}
          >
            {hit.record.page}
          </Command.Item>
        ))}
      </Command.Group>
    ))}
  </Command.List>
</Command.Root>
```

A table of contents marks the heading with `useHeadingMark`. The frame puts `list` on the element
that holds the entries and the mark (the mark's containing block), `mark` on the mark, and
`data-heading` with the heading's id on each entry. The hook moves the mark with `translate` and
gives it `data-shown` while an entry is active and `data-placed` once it has been drawn there, so
a transition written under `[data-placed]` never slides into the first place:

```tsx
const active = useActiveHeading(headings)
const { list, mark } = useHeadingMark<HTMLDivElement, HTMLSpanElement>(active)

<div ref={list}>
  <span ref={mark} aria-hidden="true" />
  {headings.map((heading) => (
    <a key={heading.id} href={`#${heading.id}`} data-heading={heading.id}>
      {heading.text}
    </a>
  ))}
</div>
```

## The document

`DocsDocument` draws a page's parsed document with the frame's own components, and the site's
directives where the Markdown names them. A directive is a component that takes its attributes
as props, and its content as children for a block; one that is not registered says so on the
page. `usePage()` gives the page to what is drawn inside it, and `useDrawnAs()` what a Markdown tag
is drawn as, for a block that looks for a list or a link in its content.

```tsx
import { DocsDocument } from "@kirana-docs/react/document"

;<DocsDocument
  document={document} // the page's generated document
  components={components} // what each Markdown tag renders as
  directives={{ badge: Badge, steps: Steps }} // <!-- ::badge label="New" -->
  page={meta}
/>
```

## TanStack Start

`/tanstack-start` is the one entry that imports a router's framework. It reads the colour mode a
reader saved: from the request on the server, so a page rendered there is written in that mode,
and from `document.cookie` in the browser. The root route asks for it before the document renders
and hands the answer to `ThemeProvider`:

```tsx
import { readThemeMode } from "@kirana-docs/react/tanstack-start"
import { ThemeProvider, modeScript } from "@kirana-docs/react/theme"

const COOKIE = "theme"

export const Route = createRootRoute({
  beforeLoad: () => ({ mode: readThemeMode(COOKIE) }),
  shellComponent: Shell,
})

function Shell({ children }: { children: ReactNode }) {
  const { mode } = Route.useRouteContext()
  return (
    <ThemeProvider defaultMode={mode} cookie={COOKIE}>
      <Document>{children}</Document>
    </ThemeProvider>
  )
}
```

`Document` renders `<html data-mode={mode}>` in the mode's classes, with `modeScript` in its
`<head>`. A page written at build time is in the system mode, since no request is there to read:
the script puts the saved mode on it before the first paint.

`@tanstack/react-start` is an optional peer dependency. Naming it is what makes TanStack Start
compile this package when it is installed, so the browser gets the half that reads
`document.cookie` and never the half that reads a request.

## Tests

In two places, since a docs site is rendered on a server before a browser has it. In Chromium,
where the hooks read scroll positions, storage, cookies, the clipboard and keys; and in Node with
no page at all, where everything has to render. Every line is covered:

```bash
vp -C packages/react exec playwright install chromium   # once
vp run test:react
```

The TanStack Start entry is the exception: only an app TanStack Start has built runs its two
halves where they belong. The product's own site is that app, and its tests read the built site
in the Worker's runtime and in Chromium (`vp run test:built`).
