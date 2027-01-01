# Kirana Docs

A documentation framework for React, styled with [Kirana](https://kirana.style). Plain Markdown in,
a site for people and agents out.

```bash
npm create kirana-docs@latest my-docs
```

**The engine, the behaviour, the frame and the scaffolder are here; the command is being built.**
`@kirana-docs/core` is the engine that runs [kirana.style](https://kirana.style), with what
[ui.kirana.style](https://ui.kirana.style) added to its own copy. `@kirana-docs/react` is the
behaviour a docs frame is drawn on, on npm from the release after 0.1.0. The frame itself is in
the registry `@kirana-docs`, installed into a site as source. `create-kirana-docs` starts a site
with all three. The command follows; its name is held on npm by a placeholder that throws when it
is imported.

## What it will be

Three layers, each with one owner:

| Layer     | Ships as                             | Holds                                                                    |
| --------- | ------------------------------------ | ------------------------------------------------------------------------ |
| Engine    | `@kirana-docs/core`, from npm        | content, navigation, search, the Markdown twin of every page, the checks |
| Behaviour | `@kirana-docs/react`, from npm       | providers, hooks and the document renderer, with no styles               |
| Frame     | source in your site, from a registry | the layout and the Markdown components, drawn with your own components   |

Beside them, `npm create kirana-docs` starts a site, and `kirana-docs` will be the command.

- **The engine is a package, the interface is yours.** The layout is installed into your site as
  source with `kirana-style ui add`, and `kirana-style ui update` keeps it in step.
- **Markdown is data, not code.** A page is plain Markdown with directives in comments, parsed at
  build time. It reads correctly on GitHub and in any editor.
- **The build fails when the docs stop being true.** A number in prose comes from data, a
  command's output from a real run, and a link from a page that exists.

## Start a site

`npm create kirana-docs@latest my-docs` writes a whole site into a new folder: pages in Markdown,
the frame and its components as source, search, light and dark, a Markdown copy of every page,
`llms.txt` and a sitemap, built to static files with TanStack Start and Vite. Its own pages say how
to write, configure and publish it. The options are in
[`packages/create`](packages/create/README.md).

A site of your own takes the same pieces one at a time: the engine
([`packages/core`](packages/core/README.md)), then the frame, as follows.

## The frame

The layout and its parts (the bar, the sidebar, the page, search, the table of contents) are
source in your site, drawn with your own Kirana UI components. Name the registry in
`kirana.config.ts`:

```ts
ui: {
  registries: {
    "@kirana-docs": "https://docs.kirana-style.workers.dev/r/{name}.json",
  },
},
```

Then add the frame, which brings its parts and `@kirana-docs/react` with it:

```bash
npx kirana-style ui add @kirana-docs/layout @kirana-docs/page
```

What a page's Markdown is drawn as comes the same way, an item for each thing a page may hold:

- `@kirana-docs/prose`: headings that link to themselves, text, lists, tables, numbered steps;
- `@kirana-docs/callout`: a note, a tip, a warning;
- `@kirana-docs/code-block`: a file under its name, commands in a terminal's window, a rule's
  two sides, the lines a change adds and removes;
- `@kirana-docs/editor-window`: code in an editor's window, with a hint after a line;
- `@kirana-docs/markdown-tabs`: a block whose headings are tabs, the open one in the address;
- `@kirana-docs/install-tabs`: one install line as the command of each package manager, the
  reader's own remembered;
- `@kirana-docs/section-cards`, `@kirana-docs/components-list`: a section's pages as cards or
  as a list of links;
- `@kirana-docs/cards`: a list of the writer's own as cards, each a link;
- `@kirana-docs/file-tree`: a nested list as a tree of files whose folders fold;
- `@kirana-docs/details`: a part of the page a reader unfolds;
- `@kirana-docs/figure`: a picture with its caption, a file for the day and one for the night;
- `@kirana-docs/image-zoom`: a picture that opens as large as the window allows.

For a component library's docs there is a group of its own, which follows the reader's framework
and base, chosen once for the site:

- `@kirana-docs/preview`: an item live in a frame, with its demo's code under it;
- `@kirana-docs/demo-source`: a demo's whole code as a block;
- `@kirana-docs/installation`: a component's Installation section, the command for each package
  manager and the steps by hand;
- `@kirana-docs/component-code`: the files a project gets when it adds an item;
- `@kirana-docs/props-table`, `@kirana-docs/anatomy`: a component's props, and its parts;
- `@kirana-docs/variant-switch`: the bases a page is published for, each a link;
- `@kirana-docs/components-matrix`: where each component is, by framework and base.

That group reads what it needs from its own provider, `ComponentDocsProvider`, beside the docs'
own: the site's frameworks and bases, and where a preview, a demo's code and a registry item's
document are served.

Each item has a map of components or of directives, and they go to `DocsDocument` together, with
your own in place of any of them:

```tsx
<DocsDocument
  document={page.document}
  components={{ ...proseComponents, ...codeComponents, ...tabsComponents }}
  directives={{ ...proseDirectives, ...tabsDirectives }}
/>
```

A page ends with a link to edit its source and the day it last changed, once the docs provider has
`editUrl` and the page is given `updated`. `@kirana-docs/banner` is a strip above the whole site
for a notice, which a reader dismisses for good.

Code is coloured by the stylesheet the engine writes beside the content
(`src/generated/highlight.css`): load it once, in the app's root.

`kirana-style ui update` later writes what the registry changed and keeps what you changed. The
address is the site's for now, before it has its own.

## The repository

| Path              | What                                                                                                     |
| ----------------- | -------------------------------------------------------------------------------------------------------- |
| `packages/core`   | `@kirana-docs/core`, the engine: no UI framework, plain data                                             |
| `packages/react`  | `@kirana-docs/react`, the behaviour: the docs provider and the hooks a frame is drawn on, with no styles |
| `packages/create` | `create-kirana-docs`, the scaffolder: `npm create kirana-docs`, and the site it writes (`template`)      |
| `registry`        | the registry `@kirana-docs`'s sources, built by `kirana-style ui build`: the docs frame and its parts    |
| `apps/site`       | the product's own site, the Cloudflare Worker `docs`; it serves the registry at `/r/{name}.json`         |

## Working here

The toolchain is [Vite+](https://viteplus.dev) (`vp`), with Bun as the package manager.

```bash
vp install          # first, and after bun.lock changes; installs the git hooks
vp check            # format, lint with the Kirana rules, types
vp run test         # the engine's, the scaffolder's and the site's tests; the behaviour package's and the registry's in Chromium
vp run registry     # the registry, built and validated into apps/site/public/r
vp run build        # the registry, then the site
vp run test:built   # the built site, served in the Worker's runtime and read by Chromium
vp run test:installed # the registry's items in a new project on each React base
vp run test:installed:oldest # the same on the oldest Kirana release the items name
vp run pack         # the packages as npm would get them, used from an empty project, and a new site built
vp run rehearse     # the release, tried against a registry of its own
vp run prepush      # all of the above: what is run before a change is handed over, and in CI
```

The pre-push hook runs the quick part (`vp run check && vp run test`).

The behaviour package's tests, the registry's and the built site's need the browser Playwright
drives, once:
`vp -C packages/react exec playwright install chromium`.

The site in development: `bun run --cwd apps/site dev`.

Every change is a pull request, squash-merged. Its title is a
[Conventional Commit](https://www.conventionalcommits.org) in lower case, since it becomes the
changelog's line.

## Releases

Every package has one version. On each push to `main`, release-please keeps a pull request open
with the next version and the changelog, read from the pull request titles since the last release.
Merging it tags the release; the workflow then packs the packages, waits for an approval, publishes
them to npm by trusted publishing (no token is stored) and installs the release from the registry
to check it.

## Licence

MIT. See [LICENSE](LICENSE).
