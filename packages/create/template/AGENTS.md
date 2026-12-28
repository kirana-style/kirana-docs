# Working on this site

A documentation site: Markdown in `content/docs`, drawn by React components in `src`, built to static files. TanStack Start on Vite, styled with Kirana.

## Where things are

- `site.config.ts`: the site's name, description, address and links.
- `content/docs/**/*.md`: the pages. A file's path is its address: `content/docs/guides/writing.md` is `/docs/guides/writing`.
- `content/docs/sections.json`: the sidebar's sections, in order.
- `docs.config.ts`: the settings of the engine, `@kirana-docs/core`.
- `src/routes`: the home page (`index.tsx`), the frame round the docs (`_docs.tsx`), a page of the docs (`_docs.docs.$.tsx`), the document (`__root.tsx`).
- `src/components/markdown.tsx`: what each part of Markdown is drawn as, and the directives.
- `src/components/docs`, `src/components/ui`, `src/lib/kirana`: installed as source from registries and recorded in `kirana-style.lock.json`. Prefer a prop or a wrapper to an edit, so `npx kirana-style ui update` can go on updating them.
- `src/lib/brand.ts`: the site's own colours, fonts and corners.

Never edit `src/generated`, `public/docs`, `public/llms.txt`, `public/llms-full.txt` or `src/routeTree.gen.ts`: they are written by the tools.

## Writing a page

- Frontmatter needs `title`, `description` and `section` (a `slug` of `sections.json`). It may have `order`, `parent`, `kind`, `new`, `status` and `keywords`. Any other key fails the build.
- A value with `: ` in it goes in quotes.
- Start the body with `# Title`. The description is drawn under it.
- Link to a page by its address, `/docs/guides/writing`, never by its file. A link that goes nowhere, to a page or to a heading, fails the build.
- It is Markdown, not MDX: no imports and no JSX. A component is a comment on a line of its own: `<!-- ::install packages="zod" -->`, or a block between `<!-- ::start:tabs -->` and `<!-- ::end:tabs -->`. The names are the `directives` in `src/components/markdown.tsx`.
- `content/docs/guides/writing.md` shows every part as it is written.

## Styling

Styles are `css({ ... })` from `@kirana-style/core`, passed to `sx` on an element, never a class name. Several are an array: `sx={[a, b]}`. Colours, sizes and spaces are tokens from `@/lib/kirana/tokens` and `@/lib/kirana/scales`, and a colour token holds its light and its dark value. A component from a package does not read `sx`: give it `{...props(style)}`, with `props` from `@kirana-style/core`.

## Checking a change

```bash
npm run typecheck   # the content's frontmatter, then the types
npm run build       # every page, as it will be published, in dist/client
```

An error in a page names its file.
