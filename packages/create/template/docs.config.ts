/**
 * The settings of the engine that turns `content/` into the site's pages, its search and its
 * Markdown copies. Each one is described at https://www.npmjs.com/package/@kirana-docs/core
 */
import type { DocsConfig } from "@kirana-docs/core/generate"

import { site } from "./site.config.ts"

export const docsConfig: DocsConfig = {
  root: import.meta.dirname,
  typesImport: "@kirana-docs/core/types",
  generatedBy: "@kirana-docs/core",
  regenerateCommand: "npm run generate",
  // The day each page last changed, from git, which its end says.
  lastModified: true,
  site: {
    url: site.url,
    fullTitle: site.name,
    // How `llms.txt` begins, before its list of pages.
    llms: [`# ${site.name}`, "", `> ${site.description}`, ""],
  },
}
