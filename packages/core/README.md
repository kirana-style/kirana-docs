# @kirana-docs/core

The engine of Kirana Docs. It turns a folder of Markdown into everything a docs site and a language
model need, at build time, so no parser or grammar ships to the browser.

Built on [`@tanstack/markdown`](https://tanstack.com) (parsing, the docs extension preset) and
`@tanstack/highlight` (code colouring). It imports no UI framework, and what it writes is plain
data.

**Not released yet.** The package is private in this workspace until the release that first
publishes it. It is the engine of kirana.style with what ui.kirana.style added to its own copy
(a page per variant, a smaller manifest, better twins and search). It still writes its pages under
`/docs` and `/blog`, knows Kirana's own commands when it colours a terminal, and names the two
chat runtimes ui.kirana.style documents. Those become settings a site passes in.

## What it produces

From `content/docs/**.md` (plus `sections.json`) and `content/blog/*.md`:

| Output                                    | For                                                      |
| ----------------------------------------- | -------------------------------------------------------- |
| `src/generated/content.gen.ts`            | the manifest: `PAGES`, `NAV`, `ORDER`, `POSTS`           |
| `src/generated/search.gen.ts`             | the search records, one per heading: `SEARCH`            |
| `src/generated/links.gen.ts`              | each variant source's variants, for links from elsewhere |
| `src/generated/pages/**.json`             | one parsed document per page, loaded when asked          |
| `src/generated/highlight.css`             | code colours as `--th-*` light-dark pairs                |
| `public/llms.txt`, `public/llms-full.txt` | the docs for language models                             |
| `public/docs/<slug>.md`                   | a Markdown twin of every page                            |

The manifest is what every page loads, so it holds only what the navigation, the pager and a page's
header read. A page's keywords are in its search record, and its headings travel with its own
document (`pageHeadings`).

After a build, `writeSitemap` (`sitemap.ts`) lists the HTML files it wrote in `sitemap.xml` and
fails on a page whose canonical link is not its own address, and `writeFeeds` (`feed.ts`) writes the
RSS feeds: the releases `changelog.ts` reads from a `CHANGELOG.md`, and the blog's posts.

It fails the build on an unknown section or group, on missing frontmatter, on a `{{fact:name}}` no
fact answers to, and on `sx=` in prose, which nothing would compile.

## Use

```ts
// scripts/generate-content.ts
import { generate } from "@kirana-docs/core/generate.ts"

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

With `check: true` nothing is written: the call fails and names the files that are out of date.

At runtime, page lookup and the documents are apart, so the list of documents (an entry per page)
stays out of the first chunk:

```ts
import {
  createDocuments,
  createPages,
  pageHeadings,
} from "@kirana-docs/core/pages.ts"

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

Docs pages: `title`, `description`, `section` (required); `parent` (a group of the section), `order`,
`status` (`planned` | `partial`), `kind` (`api` | `config` | `cli` | `diagnostics`, a badge in the
sidebar), `keywords`. Blog posts: `title`, `summary`, `date`, `author`, `tags`, and optionally `cover`
(an image URL) with `coverAlt`.

## Markdown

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
