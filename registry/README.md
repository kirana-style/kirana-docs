# The registry `@kirana-docs`

The sources of the docs frame: the layout and the Markdown components a site installs as source
with `kirana-style ui add` and keeps in step with `kirana-style ui update`. Not a package: nothing
here is published to npm. `vp run registry` builds `registry.json` into the documents the product's
site serves at `/r/{name}.json`.

**Not installable yet.** An item calls `@kirana-docs/react`, which is not published.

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
- **A link is the app's** (`useDocs().Link`), never a plain anchor: the site's router follows it.
- **What a finger presses is 44 px either way**, whatever its drawn size.
- **The same markup for every React base** an item lists (`kirana`, `base`, `aria`, `uisdk`),
  unless it calls a primitive itself.
- **A change to an item's files raises its `version`** in `registry.json`: a site's
  `kirana-style ui update` refuses files that changed under the version it installed.
  `versions.json` records each item's version beside a hash of its files, the tests hold the built
  registry to it, and `bun run --cwd registry record` writes it again once the version is raised.

The docs packages an item imports are this folder's `peerDependencies`: the least release an
installed item runs on, which the release raises with the packages' own version.

## Checks

```bash
vp run registry        # build and validate, into apps/site/public/r
vp run test:registry   # the items in Chromium, every line of the frame's files covered
```
