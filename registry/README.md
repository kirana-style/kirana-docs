# The registry `@kirana-docs`

The sources of the docs frame: the layout and the Markdown components a site installs as source
with `kirana-style ui add` and keeps in step with `kirana-style ui update`. Not a package: nothing
here is published to npm. `vp run registry` builds `registry.json` into the documents the product's
site serves at `/r/{name}.json`.

A site names the registry once, in `kirana.config.ts`, and adds what it wants:

```ts
ui: {
  registries: {
    "@kirana-docs": "https://docs.kirana-style.workers.dev/r/{name}.json",
  },
},
```

```bash
npx kirana-style ui add @kirana-docs/layout @kirana-docs/page
```

The frame is `layout` and `page` with their parts. A page's Markdown is `prose`, `callout`,
`code-block`, `editor-window`, `markdown-tabs`, `install-tabs`, `section-cards`, `cards`,
`file-tree`, `details`, `image-zoom`, `components-list` and `figure`. `page` ends with
`page-source`, and `banner` is a strip above the layout. A component library's docs add `preview`,
`demo-source`, `installation`, `component-code`, `props-table`, `anatomy`, `variant-switch` and
`components-matrix`. Code is coloured by the stylesheet the engine writes beside the content
(`src/generated/highlight.css`), which the site loads once.

That address is the site's for now, before it has its own. An item calls `@kirana-docs/react`,
which `ui add` installs with it, from the release after 0.1.0 on.

## What is here

This folder is a Kirana UI project on Kirana Primitives, set up by `kirana-style ui init`, and an
item is written in it as a site will have it.

| Path                                  | What                                                                                         |
| ------------------------------------- | -------------------------------------------------------------------------------------------- |
| `registry.json`                       | the items: each one's name, version, style modules and markup                                |
| `src/components/docs`                 | the frame's own files                                                                        |
| `src/components/ui`, `src/lib/kirana` | Kirana UI's design system and the components the frame is drawn with, as `ui add` wrote them |
| `kirana-style.lock.json`              | which of Kirana UI's items installed which file: `ui build` reads it                         |
| `versions.json`, `versions.ts`        | each item's version and its files' hash as last recorded, and what writes and checks it      |
| `test`                                | the items in Chromium, compiled by Kirana, beside the design system's tokens and reset       |

## Writing an item

- **Markup and styles, and nothing that has one right answer.** Which heading a reader is at, what
  Enter opens, where a mark stands: those are hooks of `@kirana-docs/react`, and an item calls
  them. A file a site owns is one it may change.
- **Every colour, font and radius is a token** of the design system (`@/lib/kirana/tokens`,
  `@/lib/kirana/scales`), so the frame takes a site's design with no setting of its own.
- **A site's own part is passed in**: a word (`label`), a place (`sx`), a picture or a colour for
  one part (`markSx`). Nothing names one site.
- **Draw with Kirana UI's components**, imported as this project has them
  (`@/components/ui/button`). `ui build` writes the import for an installed project and names the
  component's item in full (`@kirana/button`), so `ui add` installs it from its own registry, on
  the site's base. To use one that is not here yet: `vp exec kirana-style ui add <item>`, in this
  folder.
- **An icon is named once for every icon library**, with Kirana UI's placeholder
  (`@/lib/kirana/icons/icon-placeholder`): `lucide`, `tabler`, `hugeicons`, `phosphor` and
  `remixicon`, each as written text. `ui add` draws the site's own library's icon in its place. It
  does not read `sx`: give it `{...styleProps(style)}`. An arrow that points along a line turns
  with the line's direction (`":dir(rtl)"`).
- **Nothing in a file is named as an icon is** (`CopyIcon`, `IconCopy`): `ui add` writes an
  import of that name from the site's library, and the two then collide.
- **No `autoFocus` inside a dialog.** The dialog focuses its first field itself and, when it
  closes, gives the focus back to what had it before. An `autoFocus` takes the focus first, so
  the dialog remembers its own field and the focus is lost on closing.
- **A list worked with the arrow keys is Kirana Primitives' own part on every base**
  (`@kirana-ui/react/command`), inside the site's dialog: the keys are then the same everywhere.
- **A key a frame handles is spent** (`event.preventDefault()`): Enter in a field that closes
  what it is in would otherwise also press the control the focus goes back to.
- **A link is the app's** (`useDocs().Link`), never a plain anchor: the site's router follows it.
- **What a finger presses is 44 px either way**, whatever its drawn size.
- **A row of two keeps its two columns on a narrow screen** where each has a side, as the pager's
  cards do: stacked, one hugs the start and one the end, and the pair reads as a zig-zag.
- **An item lists the React bases it installs and type-checks on** (`kirana`, `base`, `aria`,
  `uisdk`), with the same file for each. Kirana UI's components are not the same on every base:
  React Aria's button takes no `title`, and its menu has another shape. An item drawn with such a
  part leaves that base out until it has markup for it; `vp run test:installed` says which.
- **An icon the placeholder knows.** In this folder the placeholder draws only the icons Kirana
  UI's own items use (`src/lib/kirana/icons/data.ts`): another one is drawn in a site and not in
  the tests here, so pick from that list.
- **A change to an item's files raises its `version`** in `registry.json`: a site's
  `kirana-style ui update` refuses files that changed under the version it installed.
  `versions.json` records each item's version beside a hash of its files, the tests hold the built
  registry to it, and `bun run --cwd registry record` writes it again once the version is raised.
  A new item is recorded when it is ready: one recorded and then changed before it is merged has
  its entry taken out of `versions.json` by hand, since nothing installed it.
- **Every item says the oldest Kirana it compiles on** (`"kirana": ">=0.4.11"`), one range for the
  whole registry: `kirana-style ui` writes nothing in a project on an earlier release, and says
  how to update. Taking a new Kirana here does not move it. `vp run test:installed:oldest`
  installs every item on that release; when it fails, write the file so that the release compiles
  it, or raise the range in every item, knowing that each site behind the new one must update
  Kirana before its next `ui add`. It is not a change to an item's files, so no `version` moves.

The docs packages an item imports are this folder's `peerDependencies`: the least release an
installed item runs on, which the release raises with the packages' own version.

## Tests

The items are tested in Chromium on the dev server, which compiles a module when the page first
asks for it. Two things follow, and each has failed a run in CI and passed on a faster machine:

- **A test waits for its styles**: `await mount(…)` (`test/page.tsx`) resolves once the page's
  stylesheet holds the rules of every module the test imported (`waitForStyles`). A caller that
  does not await it is a lint error.
- **A test starts with the pointer out of the way and nothing in motion**: `mount` parks the
  pointer in the page's corner, since the browser keeps it where the last test left it and what
  is drawn there is then under it (a link in its hover colour, a card lifted), and waits for
  what is moving to come to rest.
- **A module a test loads later is waited for again**: `await styled()` after it arrives, as
  the search dialog does once it first opens.
- **A test that answers `fetch` answers its own addresses alone** and passes the rest on: the
  page's stylesheet fetches itself again when another module is compiled, and a made-up answer
  would replace every style.

To run them as CI's four cores do, with nothing cached:
`rm -rf registry/node_modules/.vite && taskset -c 0-3 vp run test`.

## Checks

```bash
vp run registry        # build and validate, into apps/site/public/r
vp run test:registry   # the items in Chromium, every line of the frame's files covered
vp run test:installed  # every item added to a new project on each base, checked and type-checked
vp run test:installed:oldest  # the same on the oldest Kirana the items name
```
