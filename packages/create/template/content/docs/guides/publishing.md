---
title: Publish the site
description: Build it, look at it, and put it on a static host.
section: guides
order: 3
keywords:
  [
    deploy,
    hosting,
    build,
    github pages,
    netlify,
    vercel,
    cloudflare,
    llms.txt,
    sitemap,
  ]
---

# Publish the site

## 1. Set the address

Change `url` in `site.config.ts` to the address the site will have. Until you do, the site works, but its sitemap and canonical links name `https://example.com`.

## 2. Build it

<!-- ::install script="build" -->

The finished site is the folder `dist/client`. It is plain files: no server runs behind it, and `dist/server`, which the build used to draw the pages, does not go online.

`npm run preview` serves the result on your machine.

## 3. Upload the folder

Give your host these two settings.

| Setting        | Value           |
| -------------- | --------------- |
| Build command  | `npm run build` |
| Publish folder | `dist/client`   |

If the host asks for a Node.js version, choose 24.

The day at the end of a page, "Last updated", is the day git says its file last changed. A host that fetches only the newest commits cannot tell, and then the pages show none: ask it for the whole history (`fetch-depth: 0` in GitHub's checkout action).

> [!IMPORTANT] The site lives at the root of its domain
> `https://docs.example.com` works. A folder of another site, such as `https://example.com/docs-site/`, does not, because the site's links start at `/`.

## What the build makes

| File                        | What it is for                                             |
| --------------------------- | ---------------------------------------------------------- |
| `docs/…/index.html`         | each page, complete before any script runs                 |
| `docs/….md`                 | the same page as Markdown, which its Copy page button uses |
| `llms.txt`, `llms-full.txt` | the list of pages and the whole text, for language models  |
| `sitemap.xml`, `robots.txt` | the pages and your address, for search engines             |
| `404.html`                  | what most static hosts answer a missing address with       |
