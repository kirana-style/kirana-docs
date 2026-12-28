# @kirana-docs/core

The engine of Kirana Docs. It turns a folder of Markdown into everything a docs site and a language
model need, at build time, so no parser or grammar ships to the browser.

Built on [`@tanstack/markdown`](https://tanstack.com) (parsing, the docs extension preset) and
`@tanstack/highlight` (code colouring). It imports no UI framework, and what it writes is plain
data.

```bash
npm install @kirana-docs/core
```

**Early.** It is the engine of kirana.style with what ui.kirana.style added to its own copy (a page
per variant, a smaller manifest, better twins and search). What those two sites had written into it
is what a site passes in: where the docs and the blog answer, the site's own commands and flags,
and its chat runtimes. Before 1.0, a version that changes what the engine takes or writes is a
minor one, and the changelog says what changed.

Each module is an entry of its own, so a page in the browser loads the page lookup or the search
and never the generator: `@kirana-docs/core/generate`, `/pages`, `/search`, `/types`, `/highlight`,
`/markdown`, `/variants`, `/frontmatter`, `/package-managers`, `/changelog`, `/feed`, `/sitemap`,
`/stale-build`, `/highlight-css`, `/vite`.

## What it produces

From `content/docs/**.md` (plus `sections.json`) and `content/blog/*.md`:

| Output                                    | For                                                            |
| ----------------------------------------- | -------------------------------------------------------------- |
| `src/generated/content.gen.ts`            | the manifest: `PAGES`, `NAV`, `ORDER`, `POSTS`                 |
| `src/generated/search.gen.ts`             | the search records, one per heading: `SEARCH`                  |
| `src/generated/links.gen.ts`              | each variant source's variants, for links from elsewhere       |
| `src/generated/pages/**.json`             | one parsed document per page, loaded when asked                |
| `src/generated/highlight.css`             | code colours as `--th-*` light-dark pairs                      |
| `src/generated/updated.gen.ts`            | the day each page last changed, with `lastModified`: `UPDATED` |
| `public/llms.txt`, `public/llms-full.txt` | the docs for language models                                   |
| `public/docs/<slug>.md`                   | a Markdown twin of every page                                  |

The manifest is what every page loads, so it holds only what the navigation, the pager and a page's
header read. A page's keywords are in its search record, and its headings travel with its own
document (`pageHeadings`).

After a build, `writeSitemap` (`sitemap.ts`) lists the HTML files it wrote in `sitemap.xml` and
fails on a page whose canonical link is not its own address, and `writeFeeds` (`feed.ts`) writes the
RSS feeds: the releases `changelog.ts` reads from a `CHANGELOG.md`, and the blog's posts.

It fails the build on an unknown section or group, on missing frontmatter, on a `{{fact:name}}` no
fact answers to, on `sx=` in prose, which nothing would compile, and on a link that goes nowhere.

## Use

```ts
// scripts/generate-content.ts
import { generate } from "@kirana-docs/core/generate"

await generate({
  root: new URL("..", import.meta.url).pathname,
  typesImport: "@/lib/content",
  generatedBy: "scripts/generate-content.ts",
  regenerateCommand: "bun run generate:content",
  check: process.argv.includes("--check"),
  site: {
    url: "https://example.com",
    fullTitle: "Example docs",
    llms: ["# Example", ""],
  },
})
```

In a Vite app the generator is a plugin instead, `docs` from `@kirana-docs/core/vite`, given the same
configuration. It writes the content before a build and before the dev server answers, and again
whenever a file of the content folder changes: the open page then reloads. A mistake stops a build;
in development it is shown over the page until the file is mended.

```ts
// vite.config.ts
import { docs } from "@kirana-docs/core/vite"

export default defineConfig({ plugins: [docs(config), react()] })
```

With `check: true` nothing is written: the call fails and names the files that are out of date.

## Settings

What a site tells the engine about itself. Each has a default, so a site sets only what differs.

| Setting                            | Default        | What it is                                                                                                         |
| ---------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------ |
| `basePath`                         | `/docs`        | the URL the docs answer under; the twins are written beside the site's static files at the same path               |
| `blogPath`                         | `/blog`        | the URL the blog answers under                                                                                     |
| `highlight.commands`               | none           | the site's own commands: inline code that starts with one reads as a command line                                  |
| `highlight.flags`                  | none           | the flags of those commands: a `--name` alone is then a flag, where it would read as a CSS custom property         |
| `runtimes`                         | none           | the chat runtimes a reader chooses between, each with an id and a name; a block for one not listed fails the build |
| `frontmatter.docs`, `.blog`        | none           | a schema for the site's own frontmatter fields, whose result is each page's `data`                                 |
| `facts`                            | none           | the values prose names as `{{fact:name}}`                                                                          |
| `plain`                            | none           | the plain Markdown of the site's own components, for the twins                                                     |
| `variants`, `defaultVariant`       | none, first    | the variants a page may be published in, and the one a shared URL leads to                                         |
| `links`                            | on             | what the link check cannot see of the site (`addresses`, `ids`), or `false` to turn it off                         |
| `lastModified`                     | `false`        | writes the day each page last changed, from git                                                                    |
| `contentDir`, `generatedDir`       | under the root | where the content is read and the generated modules are written                                                    |
| `generatedBy`, `regenerateCommand` | required       | what the generated files name in their header, and what a stale check tells the writer to run                      |

`basePath` and `blogPath` each name a path of their own: `/`, a relative path or one ending in a
slash is refused, with the reason.

```ts
await generate({
  // …
  basePath: "/guide",
  highlight: { commands: ["acme"], flags: ["dry-run", "json"] },
})
```

Code that highlights outside the generator (a component that colours code in the browser, a
script) makes the same highlighter with `createInline(options)` (`highlight.ts`), or the Markdown
extensions with `createExtensions(options)` (`markdown.ts`).

At runtime, page lookup and the documents are apart, so the list of documents (an entry per page)
stays out of the first chunk:

```ts
import {
  createDocuments,
  createPages,
  pageHeadings,
} from "@kirana-docs/core/pages"

export const { findPage, pageHref, neighbours, defaultVariant } = createPages({
  pages: PAGES,
})

// In a module the docs route's loader imports when it runs:
export const loadDocument = createDocuments({
  documents: import.meta.glob("../generated/pages/**/*.json"),
  prefix: "../generated/pages/",
})
```

## A page per variant

One source can be published once per variant, for a component documented in several frameworks:

```md
---
title: Button
description: Press it.
section: components
variants: [react/base, vue/ark]
---

# Button

<!-- ::start:only vue/ark -->

Only on the Vue page.

<!-- ::end:only -->
```

- The site names its variants in `variants` of the configuration, each with an id, a label and a
  name. A source listing a variant the site does not have fails the build.
- Each variant's page is at `<folder>/<variant>/<name>` (`variantHref`). The navigation, search,
  the pager and `llms.txt` list the source once, at the URL its variants share.
- `<!-- ::start:only … -->` blocks, tabs headed by variant labels and an embed's `combinations`
  narrow the source for each variant. A page that differs more has an override,
  `<name>/<framework>-<base>.md` beside the source.
- `defaultVariant` picks the variant the shared URL leads to, `checkVariants` holds a page's list
  to the site's own source of truth, and `rewrite` changes a narrowed page for its variant.

## Frontmatter

YAML between a page's two `---` lines, read against the fields its collection has.

| Collection | Must have                            | May have                                                                                                             |
| ---------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| Docs       | `title`, `description`, `section`    | `parent` (a group of the section), `order`, `status` (`planned` or `partial`), `kind`, `new`, `keywords`, `variants` |
| Blog       | `title`, `summary`, `date`, `author` | `tags`, `cover` (an image URL) with `coverAlt`                                                                       |

A mistake fails the build with the file, the line and what to write instead:

```console
content/docs/start/install.md:3: a value with ": " in it is written in quotes: description: "Install it: one command."
content/docs/start/install.md:5: order is "3", which is text; it takes a number, as in order: 3
content/docs/start/install.md:6: unknown key "oder"; did you mean order?
```

A word stays a word: in a list of keywords, `1.0`, `null` and `2026-09-01` are kept as written.

A site's own fields go through a schema of its own, for each collection, from any library that
follows [Standard Schema](https://standardschema.dev) (Zod, Valibot, ArkType). It is given the keys
the engine has no field for, and what it returns is the page's `data` in the manifest:

```ts
import * as v from "valibot"

await generate({
  // …
  frontmatter: {
    docs: v.strictObject({ icon: v.optional(v.string()) }),
  },
})
```

Without a schema, a key the engine does not know fails the build, so a misspelt `order` is never
ignored.

## Links

Every link, image and directive's `href` of the docs and the blog is checked once the pages are
written, and all that go nowhere are told together, each with its file and its line:

```console
Links that go nowhere:
  content/docs/start/install.md:12: /docs/start/setpu: no such page; did you mean /docs/start/setup?
  content/docs/index.md:8: /docs/start/setup#frist-run: the page has no heading "frist-run"; did you mean first-run?
```

A page is linked to from the site's root (`/docs/start/setup`), never by its file or a relative
path. Nothing is fetched: another site's address is never judged. Two things only the site knows:

```ts
await generate({
  // …
  links: {
    // The addresses beside the docs and the blog. Once any is named, one that is not here is broken.
    addresses: ["/pricing", "/tags/*"],
    // Ids a component draws, which no heading of the Markdown has.
    ids: { "/docs/errors": ["E001", "E002"] },
  },
})
```

## Where a page comes from

A page's `file` in the manifest is its source, from the app's root: a frame makes the address it is
edited at from it. With `lastModified: true` the generator also asks git for the day each page last
changed, and `updatedDay(UPDATED, page)` (`/pages`) gives a page its own:

- the day is the last commit's, in UTC, so an edit has one once it is committed;
- a shallow clone cannot tell, nor can a folder without git: the days already in the file stay, and
  the build says so. In CI, fetch the whole history (`fetch-depth: 0` in GitHub's checkout action);
- `check` compares every generated file but this one's days.

## Markdown

- A fence names the lines a change takes out and puts in, by the block's own lines from 1:
  `add={3-4} remove={2}`, beside `file="…"` and the highlighted `{6}`. The Markdown twin has them
  as a diff. A line the block does not have, or a list that is none, fails the build. The marks are
  read out as "added line" and "removed line"; `--th-say-added` and `--th-say-removed` hold a
  site's own words.
- `<!-- ::name attr="…" -->` is a comment component; the site registers what each one renders.
  `install` (`packages`, `dev`) is built in, and the Markdown twins expand it into `npm install`
  lines.
- `{{fact:name}}` in prose is replaced by the value the site gives for that name, so a page states
  what the source of truth says and not a copy of it.
- Any other HTML comment on a line of its own is a note for tools and is dropped before parsing:
  `<!-- prettier-ignore -->` above a code block keeps a formatter from changing it.

## Tests

`vp run test:core` runs the unit tests with a coverage floor at today's level, so coverage can only
rise.
