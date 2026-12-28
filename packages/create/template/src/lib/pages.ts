import { createPages } from "@kirana-docs/core/pages"

import { PAGES } from "@/generated/content.gen"

export const { findPage, pageHref, neighbours } = createPages({ pages: PAGES })
