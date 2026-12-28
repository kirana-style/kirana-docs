# My docs

A documentation site made with [Kirana Docs](https://github.com/kirana-style/kirana-docs).

```bash
npm install
npm run dev
```

Then open the address it prints. The pages are the Markdown files in `content/docs`, and the site's name, address and links are in `site.config.ts`.

| Command             | What it does                                            |
| ------------------- | ------------------------------------------------------- |
| `npm run dev`       | starts the site and follows your edits                  |
| `npm run build`     | writes the finished site to `dist/client`, for any host |
| `npm run preview`   | serves the finished site on your machine                |
| `npm run typecheck` | checks the content and the TypeScript                   |

It needs Node.js 22.18, 24.11, or 26 and later.
