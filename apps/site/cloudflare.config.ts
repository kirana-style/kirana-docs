import { defineConfig } from "cf/config"

// The product's own site, which the `docs` Worker serves: one page until the framework can build
// its own documentation. Built by `vp build` (the Cloudflare plugin writes the Worker and its
// static assets to `.cloudflare/output`) and deployed with `cf deploy --prebuilt` by
// .github/workflows/site.yml.
export default defineConfig({
  worker: {
    name: "docs",
    compatibilityDate: "2026-10-01",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "@tanstack/react-start/server-entry",
    observability: {
      enabled: true,
    },
    // It answers at its workers.dev address only, where search engines are kept off it
    // (`public/_headers`, `src/headers.ts`). The site's own domain is added here as `domains`
    // when the site has documentation to show: the deploy then makes the DNS record and the
    // certificate.
    workersDev: true,
  },
})
