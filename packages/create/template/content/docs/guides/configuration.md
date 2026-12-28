---
title: Configure the site
description: The name and links, the colours and fonts, and the components.
section: guides
order: 2
keywords: [theme, colours, fonts, brand, logo, components, settings]
---

# Configure the site

## Name, address and links

`site.config.ts` is the one file every part of the site reads.

```ts file="site.config.ts"
export const site = {
  name: "Acme",
  description: "Guides and reference for Acme.",
  url: "https://docs.acme.example",
  links: [{ label: "GitHub", href: "https://github.com/acme/acme" }],
  editUrl: "https://github.com/acme/acme/edit/main",
}
```

| Setting       | Where it is used                                                   |
| ------------- | ------------------------------------------------------------------ |
| `name`        | the bar, the home page, the browser's tab and `llms.txt`           |
| `description` | the home page, search engines and `llms.txt`                       |
| `url`         | canonical links, the sitemap, `robots.txt` and the Markdown copies |
| `links`       | the bar and the home page's footer                                 |
| `editUrl`     | the "Edit this page" link at the end of each page                  |

## Colours, fonts and corners

`src/lib/brand.ts` holds your theme over the default one. Give a value to change it; a colour can be a pair, for light and dark.

```ts file="src/lib/brand.ts" {2-5}
const colours = defineTheme(theme, {
  primary: { light: "oklch(0.55 0.2 260)", dark: "oklch(0.72 0.15 260)" },
  primaryForeground: {
    light: "oklch(0.985 0 0)",
    dark: "oklch(0.2 0.05 260)",
  },
})
```

The site's icon is `public/favicon.svg`. To show a logo in the bar, change `SiteName` in `src/components/site-parts.tsx`.

## Components

The docs' components are in `src/components/docs` as source, so you can change any of them. They come from a registry: its other parts are added, and newer versions fetched, with one command each.

```bash
npx kirana-style ui add @kirana-docs/figure
npx kirana-style ui update
```

`ui update` keeps the files you have changed, and says so when the registry changed the same ones.

To use a part of your own in Markdown, register it in `src/components/markdown.tsx`. With `badge: Badge` among the `directives` there, `<!-- ::badge label="New" -->` in a page draws `<Badge label="New" />`.

## The engine

`docs.config.ts` holds the settings of the engine that reads `content`. The [engine's page on npm](https://www.npmjs.com/package/@kirana-docs/core) describes each one: values your text can name, fields of your own in the frontmatter, a page published once per variant.
