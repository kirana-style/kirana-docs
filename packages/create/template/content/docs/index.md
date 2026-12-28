---
title: Introduction
description: What is in this site, and the first things to change.
section: start
order: 1
---

# Introduction

This is a documentation site. Its pages are Markdown files in `content/docs`, and a build turns them into HTML files that any static host can serve.

The pages you see now describe the site itself. Read them once, then replace them with your own.

## What to change first

<!-- ::start:steps -->

### Name the site

Open `site.config.ts` and set the name, the description and the address the site will have.

### Edit this page

This page is `content/docs/index.md`. With `npm run dev` running, change a sentence and save: the page in your browser follows.

### Add a page of your own

[Add a page](/docs/add-a-page) takes a new file from nothing to the sidebar.

<!-- ::end:steps -->

## What is where

| Path               | What it holds                                              |
| ------------------ | ---------------------------------------------------------- |
| `site.config.ts`   | the site's name, description, address and links            |
| `content/docs`     | the pages, and `sections.json`, which names their sections |
| `src/components`   | the components the site is drawn with, all of them yours   |
| `src/routes`       | the home page, the docs and what they share                |
| `src/lib/brand.ts` | your colours, fonts and corners                            |
| `public`           | files served as they are: the icon, pictures, downloads    |

## Commands

| Command             | What it does                              |
| ------------------- | ----------------------------------------- |
| `npm run dev`       | starts the site and follows your edits    |
| `npm run build`     | writes the finished site to `dist/client` |
| `npm run preview`   | serves the finished site on your machine  |
| `npm run typecheck` | checks the content and the TypeScript     |
