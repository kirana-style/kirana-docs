import { pageHeadings, updatedDay } from "@kirana-docs/core/pages"
import { createFileRoute, notFound } from "@tanstack/react-router"

import { DocsPage } from "@/components/docs/page"
import { Markdown } from "@/components/markdown"
import { UPDATED } from "@/generated/updated.gen"
import { pageHead } from "@/lib/page-head"
import { findPage, neighbours, pageHref } from "@/lib/pages"

import { site } from "../../site.config.ts"

export const Route = createFileRoute("/_docs/docs/$")({
  loader: async ({ params }) => {
    const page = findPage(pageHref(params._splat))
    if (!page) throw notFound()
    // Imported here, so the list of every page's file is not in the first load.
    const { loadDocument } = await import("@/lib/documents")
    return { page, document: await loadDocument(page.href) }
  },
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({
          title: `${loaderData.page.title} · ${site.name}`,
          description: loaderData.page.description,
          path: loaderData.page.href,
        })
      : {},
  component: Page,
})

function Page() {
  const { page, document } = Route.useLoaderData()
  return (
    <DocsPage
      page={page}
      headings={pageHeadings(document)}
      {...neighbours(page.href)}
      updated={updatedDay(UPDATED, page)}
    >
      <Markdown document={document} page={page} />
    </DocsPage>
  )
}
