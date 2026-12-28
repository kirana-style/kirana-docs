# create-kirana-docs

Starts a documentation site with [Kirana Docs](https://github.com/kirana-style/kirana-docs):

```bash
npm create kirana-docs@latest my-docs
cd my-docs
npm run dev
```

`pnpm create kirana-docs`, `yarn create kirana-docs` and `bun create kirana-docs` do the same with their own package manager. A site started with Yarn keeps its packages in `node_modules` (`.yarnrc.yml`), where TypeScript and editors read them.

The site is Markdown in `content/docs`, drawn by React components that are yours to edit, on TanStack Start and Vite. It has navigation, search, light and dark, coloured code, install commands for each package manager, a Markdown copy of every page, `llms.txt` and a sitemap. `npm run build` writes it as static files, for any host that serves a folder at the root of a domain.

## Options

| Option          | What it does                                                 |
| --------------- | ------------------------------------------------------------ |
| `[directory]`   | where to write the site; `.` is this folder, if it is empty  |
| `--name <name>` | what the site is called; from the directory's name otherwise |
| `--yes`, `-y`   | asks nothing, and takes the defaults                         |
| `--no-install`  | leaves out installing the packages                           |
| `--no-git`      | leaves out `git init`                                        |

With npm, options go after `--`: `npm create kirana-docs@latest my-docs -- --name "Acme"`.

It writes only into a new or an empty folder, never over a file, and it sends nothing anywhere. The site's files are in this package, so its version is the version of what you get. It needs Node.js 22.18, 24.11, or 26 and later.
