import { site } from "../../site.config.ts"

/** What a page says of itself in its `<head>`. The sitemap needs each page's canonical link. */
export function pageHead({
  title,
  description,
  path,
}: {
  title: string
  description: string
  /** The page's address on this site: `/docs`. */
  path: string
}) {
  const url = `${site.url}${path}`
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:site_name", content: site.name },
      { property: "og:type", content: "website" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
    ],
    links: [{ rel: "canonical", href: url }],
  }
}
