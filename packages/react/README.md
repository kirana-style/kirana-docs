# @kirana-docs/react

The behaviour of [Kirana Docs](https://github.com/kirana-style/kirana-docs) for React: the docs
provider and the hooks a docs frame is drawn on. It holds what has one right answer (which
heading a reader is at, what Enter opens in search, what a copied page is) and no styles and no
markup: a site draws its own frame with its own components and calls these.

**Not published yet.** It is used from this repository until the frame that is built on it is
ready; its name is held on npm by a placeholder that throws when it is imported.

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
  }}
>
  {children}
</DocsProvider>
```

`useDocs()` returns it, and stops with a message outside the provider.

## The hooks

| Entry            | Hook                                  | Gives                                                                                                         |
| ---------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `/headings`      | `useActiveHeading(headings, offset?)` | the id of the heading the reader is at: the last one past a line near the top, and the page's last at its end |
| `/search`        | `useSearch(open)`                     | the query, the hits grouped by section in rank order, the hit Enter opens, and `choose`                       |
| `/search`        | `useSearchHotkey(toggle, enabled?)`   | ⌘K and Ctrl+K                                                                                                 |
| `/preferences`   | `usePreference(preference)`           | a reader's choice kept in storage: off on the server, switched after hydration, shared between tabs           |
| `/page-markdown` | `usePageMarkdown(href)`               | a page's Markdown twin: its address, and `copy`, which never copies an answer that is not the twin            |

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

## Tests

Every test runs in Chromium, since the hooks read scroll positions, storage, the clipboard and
keys, and every line is covered:

```bash
vp -C packages/react exec playwright install chromium   # once
vp run test:react
```
