# @kirana-docs/core

The engine of Kirana Docs. It turns a folder of Markdown into everything a docs site and a language
model need, at build time, so no parser or grammar ships to the browser.

Built on [`@tanstack/markdown`](https://tanstack.com) (parsing, the docs extension preset) and
`@tanstack/highlight` (code colouring). It imports no UI framework, and what it writes is plain
data.

**Not released yet.** The package is private in this workspace until the release that first
publishes it. It is the engine as kirana.style runs it, moved here unchanged, so it still writes
its pages under `/docs` and `/blog` and knows Kirana's own commands when it colours a terminal.
Those become settings a site passes in.

## What it produces

From `content/docs/**.md` (plus `sections.json`) and `content/blog/*.md`:

| Output                                    | For                                             |
| ----------------------------------------- | ----------------------------------------------- |
| `src/generated/content.gen.ts`            | the manifest: `PAGES`, `NAV`, `ORDER`, `POSTS`  |
| `src/generated/search.gen.ts`             | the search records, one per heading: `SEARCH`   |
| `src/generated/pages/**.json`             | one parsed document per page, loaded when asked |
| `src/generated/highlight.css`             | code colours as `--th-*` light-dark pairs       |
| `public/llms.txt`, `public/llms-full.txt` | the docs for language models                    |
| `public/docs/<slug>.md`                   | a Markdown twin of every page                   |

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

At runtime:

```ts
import { createPages } from "@kirana-docs/core/pages.ts"
import { search } from "@kirana-docs/core/search.ts"

export const { findPage, pageHref, loadDocument, neighbours } = createPages({
  pages: PAGES,
  documents: import.meta.glob("../generated/pages/**/*.json"),
  prefix: "../generated/pages/",
})
```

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
