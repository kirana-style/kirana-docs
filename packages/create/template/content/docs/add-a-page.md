---
title: Add a page
description: From an empty file to a page in the sidebar.
section: start
order: 2
keywords: [new page, frontmatter, sidebar, section, order]
---

# Add a page

A page is one Markdown file. Its place in `content/docs` is its address: `content/docs/guides/install.md` is `/docs/guides/install`.

## 1. Create the file

Start it with its frontmatter, the lines between the two `---`, then write.

```md file="content/docs/guides/install.md"
---
title: Install
description: Get the project running on your machine.
section: guides
order: 1
---

# Install

Your text starts here.
```

Save it while `npm run dev` runs, and the page is in the sidebar.

## 2. Fill in the frontmatter

| Field         | Needed | What it does                                                        |
| ------------- | ------ | ------------------------------------------------------------------- |
| `title`       | yes    | the page's name in the sidebar, the browser's tab and search        |
| `description` | yes    | one sentence under the title, on cards and in search engines        |
| `section`     | yes    | the section the page is listed in, by its `slug` in `sections.json` |
| `order`       | no     | its place in the section, smallest first                            |
| `parent`      | no     | a group inside the section, to fold pages together                  |
| `kind`        | no     | a short label beside the title in the sidebar                       |
| `keywords`    | no     | other words search should find the page by: `[setup, download]`     |

A missing title or a misspelt field stops the build, with a message that names the file. While `npm run dev` runs it is shown over the page until you mend the file.

## 3. Add a section

Sections are listed in `content/docs/sections.json`, in the order the sidebar shows them. A section with no pages is left out.

```json file="content/docs/sections.json"
[
  { "slug": "start", "label": "Start here" },
  {
    "slug": "guides",
    "label": "Guides",
    "groups": [{ "slug": "hosting", "label": "Hosting" }]
  }
]
```

With `parent: hosting` in its frontmatter, a page of the `guides` section goes in the Hosting group.
