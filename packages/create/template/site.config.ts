/**
 * This site: what it is called, where it lives and what it links to. Start here.
 */
export const site = {
  /** Shown in the bar, in the browser's tab and in `llms.txt`. */
  name: "My docs",

  /** One sentence: under the name on the home page, and in search results. */
  description: "Guides and reference for the project.",

  /**
   * The address the site is published at, with no slash at the end. It is written into every
   * page's canonical link, the sitemap and the Markdown copies, so change it before you publish.
   */
  url: "https://example.com",

  /** Links in the bar: `{ label: "GitHub", href: "https://github.com/you/project" }`. */
  links: [] as readonly { label: string; href: string }[],

  /**
   * Where a page is edited, for the link at its end: this folder in the repository's editor, as
   * in "https://github.com/you/project/edit/main". Empty, there is no link.
   */
  editUrl: "",
}
