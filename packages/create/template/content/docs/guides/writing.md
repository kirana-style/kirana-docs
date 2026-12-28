---
title: Write a page
description: The Markdown a page can use, each part as you write it and as it looks.
section: guides
order: 1
keywords: [markdown, syntax, callout, code, tabs, table, steps]
---

# Write a page

A page is ordinary Markdown: headings, **bold**, _italic_, `code`, [links](/docs), lists, tables and pictures. The parts below are the ones worth seeing once.

## Links

Write the address of a page from the root of the site, with a heading after `#` if you want one.

```md
See [the frontmatter](/docs/add-a-page#2-fill-in-the-frontmatter).
```

See [the frontmatter](/docs/add-a-page#2-fill-in-the-frontmatter).

A link to a page or a heading that is not there stops the build, with the file and the line that holds it.

## Callouts

A quote that starts with its kind is a callout. The kinds are `NOTE`, `TIP`, `IMPORTANT`, `WARNING` and `CAUTION`; a title of your own may follow.

```md
> [!TIP] Name the result
> Say what the reader will have at the end of the page, in its first paragraph.
```

> [!TIP] Name the result
> Say what the reader will have at the end of the page, in its first paragraph.

> [!CAUTION]
> Keep this one for what cannot be undone.

## Code

Name the language after the fence. `file="…"` puts the file's name over the block, and `{2}` marks a line, `{2,4-6}` several.

````md
```ts file="src/greet.ts" {2}
export function greet(name: string) {
  return `Hello, ${name}`
}
```
````

```ts file="src/greet.ts" {2}
export function greet(name: string) {
  return `Hello, ${name}`
}
```

`add={…}` and `remove={…}` mark the lines a change puts in and takes out.

````md
```ts file="src/greet.ts" add={3} remove={2}
export function greet(name: string) {
  return "Hello, " + name
  return `Hello, ${name}`
}
```
````

```ts file="src/greet.ts" add={3} remove={2}
export function greet(name: string) {
  return "Hello, " + name
  return `Hello, ${name}`
}
```

A `bash` block is drawn as a terminal. In a `console` block, lines that start with `$` are commands and the rest is what they printed; the copy button takes the commands alone.

```console
$ node --version
v24.11.0
```

## Install commands

One line gives the command for every package manager. A reader's choice is remembered on every page.

```md
<!-- ::install packages="zod" dev="vitest" -->
```

<!-- ::install packages="zod" dev="vitest" -->

`run="…"` shows how to run a package that is not installed, and `script="dev"` how to run one of the project's own scripts.

## Tabs

Between the two markers, each heading is a tab.

```md
<!-- ::start:tabs -->

### macOS

Press Command and K.

### Windows

Press Ctrl and K.

<!-- ::end:tabs -->
```

<!-- ::start:tabs -->

### macOS

Press Command and K.

### Windows

Press Ctrl and K.

<!-- ::end:tabs -->

## Steps

Between these two, each third-level heading is a step.

```md
<!-- ::start:steps -->

### Download it

### Open it

<!-- ::end:steps -->
```

A heading that starts with a number, as `## 1. Create the file` does, is drawn with its number too.

## Cards for a section

`<!-- ::section-cards section="start" -->` lists every page of a section with its description, so the list is never out of date.

<!-- ::section-cards section="start" -->

## Cards of your own

A list between these two is drawn as cards, in your words, leading anywhere.

```md
<!-- ::start:cards -->

- [Add a page](/docs/add-a-page): From an empty file to the sidebar.
- [Vite](https://vite.dev): The tool that builds this site.

<!-- ::end:cards -->
```

<!-- ::start:cards -->

- [Add a page](/docs/add-a-page): From an empty file to the sidebar.
- [Vite](https://vite.dev): The tool that builds this site.

<!-- ::end:cards -->

## Files and folders

A nested list becomes a tree. A name that ends in `/` is a folder, and a bold one is the file the text is about.

```md
<!-- ::start:files -->

- content/
  - docs/
    - sections.json: the sidebar's sections
    - **install.md**: the page you write
- site.config.ts

<!-- ::end:files -->
```

<!-- ::start:files -->

- content/
  - docs/
    - sections.json: the sidebar's sections
    - **install.md**: the page you write
- site.config.ts

<!-- ::end:files -->

## Folded text

What only some readers need can be folded. The first line, in bold, is the title.

```md
<!-- ::start:details -->

**What if I have no account?**

Ask an administrator for one.

<!-- ::end:details -->
```

<!-- ::start:details -->

**What if I have no account?**

Ask an administrator for one.

<!-- ::end:details -->

## Tables and pictures

```md
| Plan | Seats |
| ---- | ----- |
| Team | 10    |

![The settings page](/pictures/settings.png)
```

| Plan | Seats |
| ---- | ----- |
| Team | 10    |

A picture goes in `public`: `public/pictures/settings.png` is `/pictures/settings.png`. Describe it between the brackets for readers who cannot see it. One that is larger than the page opens at its full size when it is pressed.
